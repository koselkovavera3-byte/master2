const MAX_PHOTOS=2;
const MAX_PHOTO_BYTES=900*1024;
const ALLOWED_TYPES=new Set(["image/jpeg","image/png","image/webp"]);
const clean=(value,max=2000)=>String(value??"").replace(/[\\u0000-\\u001F\\u007F]/g," ").trim().slice(0,max);
function parsePhotos(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>MAX_PHOTOS)throw new Error("Можно прикрепить не более двух фотографий.");
 return value.map(file=>{
  const name=clean(file?.name,100).replace(/[^a-zA-Z0-9._-]/g,"_")||"photo";
  const type=String(file?.type||"").toLowerCase();
  const content=String(file?.content||"");
  if(!ALLOWED_TYPES.has(type))throw new Error("Допустимы только JPG, PNG и WebP.");
  if(!/^[A-Za-z0-9+/]+={0,2}$/.test(content))throw new Error("Не удалось прочитать одно из изображений.");
  const buffer=Buffer.from(content,"base64");
  if(!buffer.length||buffer.length>MAX_PHOTO_BYTES||buffer.toString("base64").replace(/=+$/,"")!==content.replace(/=+$/,""))throw new Error("Каждое изображение должно быть не больше 900 КБ.");
  const signature=type==="image/jpeg"?buffer[0]===0xff&&buffer[1]===0xd8:type==="image/png"?buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):buffer.toString("ascii",0,4)==="RIFF"&&buffer.toString("ascii",8,12)==="WEBP";
  if(!signature)throw new Error("Содержимое файла не соответствует его формату.");
  return {name,type,content,buffer};
 });
}
export default async function handler(req,res){
 res.setHeader("Content-Type","application/json; charset=utf-8");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({ok:false,error:"Метод не поддерживается."});}
 if(!/^application\\/json(?:\\s*;|$)/i.test(req.headers["content-type"]||""))return res.status(415).json({ok:false,error:"Ожидается JSON."});
 const body=req.body&&typeof req.body==="object"&&!Array.isArray(req.body)?req.body:{};
 if(clean(body.website,200))return res.status(200).json({ok:true});
 const lead={name:clean(body.name,120),contact:clean(body.contact,120),service:clean(body.service,160),object:clean(body.object,120),area:clean(body.area,40),details:clean(body.details,2000)};
 if(!lead.name||!lead.contact||!lead.service)return res.status(400).json({ok:false,error:"Заполните имя, контакт и услугу."});
 if(!["on","true",true].includes(body.consent))return res.status(400).json({ok:false,error:"Необходимо согласие на обработку персональных данных."});
 let photos;
 try{photos=parsePhotos(body.photos)}catch(error){return res.status(400).json({ok:false,error:error.message})}
 const message=["НОВАЯ ЗАЯВКА — MASTER 2","", "Имя: "+lead.name,"Контакт: "+lead.contact,"Услуга: "+lead.service,"Объект: "+(lead.object||"Не указан"),"Площадь: "+(lead.area||"Не указана"),"Комментарий: "+(lead.details||"Нет"),"Фотографий: "+photos.length].join("\\n");
 const tg=Boolean(process.env.TELEGRAM_BOT_TOKEN&&process.env.TELEGRAM_CHAT_ID),mail=Boolean(process.env.RESEND_API_KEY&&process.env.LEADS_TO_EMAIL&&process.env.LEADS_FROM_EMAIL);
 if(!tg&&!mail)return res.status(503).json({ok:false,error:"Приём заявок ещё не подключён. Пожалуйста, попробуйте позже."});
 const tasks=[];
 if(tg)tasks.push((async()=>{const sent=await fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:process.env.TELEGRAM_CHAT_ID,text:message}),signal:AbortSignal.timeout(10000)});const result=await sent.json().catch(()=>({}));if(!sent.ok||!result.ok)throw Error("Telegram failed");for(const photo of photos){const form=new FormData();form.append("chat_id",process.env.TELEGRAM_CHAT_ID);form.append("photo",new Blob([photo.buffer],{type:photo.type}),photo.name);const response=await fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/sendPhoto",{method:"POST",body:form,signal:AbortSignal.timeout(15000)});const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw Error("Telegram photo delivery failed")}return "telegram"})());
 if(mail)tasks.push((async()=>{const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.LEADS_FROM_EMAIL,to:[process.env.LEADS_TO_EMAIL],subject:"Новая заявка с сайта MASTER 2",text:message,attachments:photos.map(p=>({filename:p.name,content:p.content}))}),signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error("Email failed");return "email"})());
 const results=await Promise.allSettled(tasks),delivered=results.filter(x=>x.status==="fulfilled").map(x=>x.value);
 if(delivered.length===tasks.length)return res.status(200).json({ok:true,delivered,photos:photos.length});
 if(delivered.length)return res.status(200).json({ok:true,partial:true,delivered,photos:photos.length,message:"Заявка доставлена по одному из подключённых каналов."});
 return res.status(502).json({ok:false,error:"Не удалось доставить заявку. Попробуйте позже."});
}