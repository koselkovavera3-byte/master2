export default async function handler(req,res){
res.setHeader("Content-Type","application/json; charset=utf-8");
if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({ok:false,error:"Метод не поддерживается."});}
if(!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"]||""))return res.status(415).json({ok:false,error:"Ожидается JSON."});
const body=req.body&&typeof req.body==="object"&&!Array.isArray(req.body)?req.body:{};
const clean=(v,max=2000)=>String(v??"").replace(/[\u0000-\u001F\u007F]/g," ").trim().slice(0,max);
if(clean(body.website,200))return res.status(200).json({ok:true});
const lead={name:clean(body.name,120),contact:clean(body.contact,120),service:clean(body.service,160),object:clean(body.object,120),area:clean(body.area,40),details:clean(body.details,2000)};
if(!lead.name||!lead.contact||!lead.service)return res.status(400).json({ok:false,error:"Заполните имя, контакт и услугу."});
if(!["on","true",true].includes(body.consent))return res.status(400).json({ok:false,error:"Необходимо согласие на обработку персональных данных."});
const message=["НОВАЯ ЗАЯВКА — MASTER 2","", "Имя: "+lead.name,"Контакт: "+lead.contact,"Услуга: "+lead.service,"Объект: "+(lead.object||"Не указан"),"Площадь: "+(lead.area||"Не указана"),"Комментарий: "+(lead.details||"Нет")].join("\n");
const tg=Boolean(process.env.TELEGRAM_BOT_TOKEN&&process.env.TELEGRAM_CHAT_ID),mail=Boolean(process.env.RESEND_API_KEY&&process.env.LEADS_TO_EMAIL&&process.env.LEADS_FROM_EMAIL);
if(!tg&&!mail)return res.status(503).json({ok:false,error:"Приём заявок ещё не подключён. Пожалуйста, попробуйте позже."});
const tasks=[];
if(tg)tasks.push(fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:process.env.TELEGRAM_CHAT_ID,text:message}),signal:AbortSignal.timeout(10000)}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw Error("Telegram failed");return "telegram"}));
if(mail)tasks.push(fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.LEADS_FROM_EMAIL,to:[process.env.LEADS_TO_EMAIL],subject:"Новая заявка с сайта MASTER 2",text:message}),signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error("Email failed");return "email"}));
const results=await Promise.allSettled(tasks),delivered=results.filter(x=>x.status==="fulfilled").map(x=>x.value);
if(delivered.length===tasks.length)return res.status(200).json({ok:true,delivered});
if(delivered.length)return res.status(200).json({ok:true,partial:true,delivered,message:"Заявка доставлена по одному из подключённых каналов."});
return res.status(502).json({ok:false,error:"Не удалось доставить заявку. Попробуйте позже."});
}