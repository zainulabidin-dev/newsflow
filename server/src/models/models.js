import mongoose from 'mongoose';
const { Schema } = mongoose;
const opts = { timestamps:true, strict:false };
// Collection architecture for NewsFlow (section 31). Schemas validate core
// fields; editorial documents carry rich structured content.
const defs = {
  User:{name:String,email:{type:String,unique:true,index:true},role:{type:String,index:true},passwordHash:String,status:String,preferences:Object},
  Role:{name:{type:String,unique:true},permissions:[String]},
  Permission:{key:{type:String,unique:true},description:String},
  Article:{slug:{type:String,unique:true,index:true},headline:String,category:{type:String,index:true},status:{type:String,index:true},edition:String,language:String,publishedAt:Date,tags:[String],authorId:String},
  Category:{slug:{type:String,unique:true},name:String,order:Number,active:Boolean},
  Tag:{slug:{type:String,unique:true},name:String},
  Author:{name:String,role:String,bio:String},
  Bookmark:{userId:{type:String,index:true},articleId:String,folderId:String},
  ReadingList:{userId:String,name:String,articleIds:[String]},
  ReadingHistory:{userId:{type:String,index:true},articleId:String,readAt:Date},
  Comment:{articleId:{type:String,index:true},userId:String,parentId:String,status:String,body:String},
  Notification:{userId:{type:String,index:true},type:String,read:Boolean},
  Subscription:{email:{type:String,unique:true},status:String},
  Newsletter:{name:String,subject:String,templateId:String},
  NewsletterCampaign:{subject:String,status:String,scheduledAt:Date,sentAt:Date},
  Media:{localPath:String,remoteUrl:String,category:String,licenseType:String},
  Advertisement:{placement:String,status:String,advertiser:String,impressions:Number,clicks:Number},
  AdCampaign:{advertiser:String,startsAt:Date,endsAt:Date},
  LiveCoverage:{title:String,active:Boolean},
  LiveUpdate:{coverageId:String,reporter:String,text:String},
  EditorialAssignment:{assigneeId:String,status:String,deadline:Date},
  EditorialReview:{articleId:String,reviewerId:String,decision:String,note:String},
  EditorialCalendar:{title:String,at:Date,kind:String},
  ArticleRevision:{articleId:String,version:Number,editorId:String},
  Page:{slug:{type:String,unique:true},title:String},
  HomepageSection:{key:{type:String,unique:true},visible:Boolean,order:Number},
  NavigationMenu:{name:String,items:[Object]},
  WebsiteSetting:{key:{type:String,unique:true},value:Object},
  SeoMetadata:{path:{type:String,unique:true},title:String,description:String},
  Report:{type:String,createdBy:String},
  AuditLog:{userId:String,action:String,entity:String},
  AnalyticsEvent:{type:{type:String,index:true},articleId:String,at:Date},
  EpaperEdition:{date:{type:String,unique:true}},
  AiActivityLog:{userId:String,action:String},
};
export const models = {};
for(const [name,fields] of Object.entries(defs)){
  models[name] = mongoose.models[name] || mongoose.model(name, new Schema(fields,opts));
}
export default models;
