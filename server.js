import express from "express";
import sqlite3 from "sqlite3";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import cors from "cors";
import { evaluatePrompt } from "./promptEvaluator.js";

const app=express();
const db=new sqlite3.Database("./journoul.db");
const SECRET=process.env.JWT_SECRET||"secret";

app.use(cors());
app.use(express.json());

db.run("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,password TEXT)");
db.run("CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY,user_id INTEGER,title TEXT,body TEXT,mood TEXT,created_at INTEGER)");

function auth(req,res,next){
const t=req.headers.authorization?.split(" ")[1];
if(!t)return res.sendStatus(401);
try{req.user=jwt.verify(t,SECRET);next();}catch{res.sendStatus(401);}
}

app.post("/auth/register",async(req,res)=>{
const h=await bcrypt.hash(req.body.password,10);
db.run("INSERT INTO users(email,password) VALUES(?,?)",[req.body.email,h],()=>res.json({ok:true}));
});

app.post("/auth/login",(req,res)=>{
db.get("SELECT * FROM users WHERE email=?",[req.body.email],async(e,u)=>{
if(!u||!await bcrypt.compare(req.body.password,u.password))return res.sendStatus(401);
res.json({token:jwt.sign({id:u.id},SECRET)});
});
});

app.post("/entries",auth,(req,res)=>{
db.run("INSERT INTO entries(user_id,title,body,mood,created_at) VALUES(?,?,?,?,?)",
[req.user.id,req.body.title,req.body.body,req.body.mood,Date.now()],()=>res.json({ok:true}));
});

app.post("/prompts/evaluate",(req,res)=>{
res.json(evaluatePrompt(req.body?.prompt));
});

app.listen(4000,()=>console.log("Backend running"));
