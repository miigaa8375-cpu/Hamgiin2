import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore,collection,doc,getDoc,getDocs,setDoc,deleteDoc,writeBatch } from 'firebase/firestore';
import { firebaseConfig, VOTE_MODE, ALLOW_SELF_VOTE } from './config.js';
export const useFirebase=!!(firebaseConfig.apiKey&&firebaseConfig.projectId&&firebaseConfig.appId);
export const app=useFirebase?initializeApp(firebaseConfig):null;
export const db=app?getFirestore(app):null;
export const auth=app?getAuth(app):null;
export { collection,getDoc, getDocs,doc,setDoc };
const votesCol=()=>collection(db,'votes');
const voteKey=(v,c)=>`${v}_${c}`;
const localVotes=()=>JSON.parse(localStorage.getItem('ca-votes')||'{}');
export async function hasVoted(voter,categoryId){if(VOTE_MODE==='single'){const all=await loadVotes();return all.some(v=>v.voterKey===voterKey(voter))}return useFirebase?(await getDoc(doc(db,'votes',voteKey(voterKey(voter),categoryId)))).exists():!!localVotes()[voteKey(voterKey(voter),categoryId)]}
const voterKey=n=>n.toLocaleLowerCase('mn').replace(/[\s-]/g,'').normalize('NFC');
export async function saveVote(voter,categoryId,nominee){if(!voter)throw Error('Санал өгөхийн тулд эхлээд нэвтэрнэ үү.');if(!ALLOW_SELF_VOTE&&voterKey(voter)===voterKey(nominee))throw Error('Өөртөө санал өгөх боломжгүй.');if(await hasVoted(voter,categoryId))throw Error('Та энэ ангилалд санал өгсөн байна.');const id=voteKey(voterKey(voter),categoryId),record={id,voterKey:voterKey(voter),categoryId,nominee,createdAt:Date.now()};if(useFirebase)await setDoc(doc(db,'votes',id),record);else{const all=localVotes();if(all[id])throw Error('Та энэ ангилалд санал өгсөн байна.');all[id]=record;localStorage.setItem('ca-votes',JSON.stringify(all))}return record;}
export async function loadVotes(){return useFirebase?(await getDocs(votesCol())).docs.map(d=>d.data()):Object.values(localVotes())}
export async function loadUsers(){if(useFirebase)return (await getDocs(collection(db,'users'))).docs.map(d=>d.data());return Object.values(JSON.parse(localStorage.getItem('ca-users')||'{}'))}
export async function adminAction(action,value){if(useFirebase){if(action==='resetVotes'){const s=await getDocs(votesCol()),b=writeBatch(db);s.docs.forEach(d=>b.delete(d.ref));await b.commit();return}if(action==='hideResults'||action==='openResults'||action==='closeVotes'||action==='openVotes'){await setDoc(doc(db,'settings','app'),{[action==='hideResults'||action==='openResults'?'resultsHidden':'votesClosed']:action==='hideResults'||action==='closeVotes'});return}if(action==='resetPin')return}if(action==='resetVotes')localStorage.removeItem('ca-votes');if(['hideResults','openResults','closeVotes','openVotes'].includes(action)){const s=JSON.parse(localStorage.getItem('ca-settings')||'{}');s[action==='hideResults'||action==='openResults'?'resultsHidden':'votesClosed']=action==='hideResults'||action==='closeVotes';localStorage.setItem('ca-settings',JSON.stringify(s))}}
export async function appSettings(){if(useFirebase){const s=await getDoc(doc(db,'settings','app'));return s.exists()?s.data():{}}return JSON.parse(localStorage.getItem('ca-settings')||'{}')}
