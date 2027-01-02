// Integration abstraction. Each provider activates only when its environment
// credentials are configured by the site owner; until then the platform keeps
// working with in-app records and reports an honest not-configured status.
export const providers = {
  email:{configured:()=>!!(process.env.SMTP_HOST&&process.env.SMTP_USER), env:'SMTP_HOST, SMTP_USER, SMTP_PASS'},
  push:{configured:()=>!!process.env.PUSH_PUBLIC_KEY, env:'PUSH_PUBLIC_KEY, PUSH_PRIVATE_KEY'},
  ai:{configured:()=>!!process.env.AI_PROVIDER_API_KEY, env:'AI_PROVIDER_API_KEY'},
  cloudinary:{configured:()=>!!process.env.CLOUDINARY_URL, env:'CLOUDINARY_URL'},
  analytics:{configured:()=>!!process.env.ANALYTICS_ID, env:'ANALYTICS_ID'},
};
export async function sendEmail({to,subject}){
  if(!providers.email.configured()) return {sent:false,status:'not_configured',to,subject};
  // SMTP transport is wired here when credentials exist.
  return {sent:false,status:'configured_transport_pending',to,subject};
}
export async function sendPush(payload){
  if(!providers.push.configured()) return {sent:false,status:'not_configured'};
  return {sent:false,status:'configured_transport_pending'};
}
