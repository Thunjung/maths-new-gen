'use strict';
firebase.initializeApp({
  apiKey:'AIzaSyB02qSF5-PFTQlZdaYRi6OxeQMFsfezp54',
  projectId:'mng-maths-new-gen', authDomain:'mng-maths-new-gen.firebaseapp.com',
  appId:'1:525152203786:web:64d3150a35d84372f6dbf3'
});
const mngAuth=firebase.auth();
// Lesson pages sign in only to send results (MNGBackup), so they do not load Firestore.
const mngDB=firebase.firestore?.();
// Safari, and every browser on an iPhone or iPad. With Firebase 12.6.0 the usual connection to Firestore sometimes stops
// answering there (13 of 70 test visits waited over 8 seconds); long polling did not (0 of 70). login-cloud.js uses this too.
const appleBrowser=/^Apple/.test(navigator.vendor);
if (appleBrowser) mngDB?.settings({experimentalForceLongPolling:true,experimentalAutoDetectLongPolling:false,merge:true});
const authReady=mngAuth.setPersistence(firebase.auth.Auth.Persistence.SESSION)
  .then(()=>new Promise(resolve=>{
    const stop=mngAuth.onAuthStateChanged(user=>{stop();resolve(user);});
  }));
const serverTime=()=>firebase.firestore.FieldValue.serverTimestamp();
const ref=(collection,id)=>mngDB.collection(collection).doc(id);
// A student may pick any code: Thai, spaces, signs, emoji. Typed again with other capitals or extra spaces it is still the same code.
const studentKey=typed=>String(typed??'').normalize('NFC').replace(/\u0e4d\u0e32/g,'\u0e33').replace(/\s+/g,' ').replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu,'').trim().replace(/ \(/g,'(').toUpperCase();
// The code is kept inside the account's address as 1 to 24 bytes, the most that firestore.rules and passwords.gs accept.
// English and Thai take one byte a letter. Anything else is marked with 01 and written as UTF-8. Never change this, or students can't sign in.
function codeBytes(id) {
  const plain=Array.from(id,c=>{const n=c.codePointAt(0);return n>=0x20 && n<0x7f?n:n>0xe00 && n<0xe5c?n-0xd60:0;});
  return plain.includes(0)?[1,...new TextEncoder().encode(id)]:plain;
}
const codeFits=id=>!!id && codeBytes(id).length<=24;
function studentEmail(id) {
  return 's'+codeBytes(id).map(n=>n.toString(16).padStart(2,'0')).join('')+'@mng-maths-new-gen.invalid';
}
function decodeId(email) {
  if (!/^s(?:[0-9a-f]{2}){1,24}@mng-maths-new-gen\.invalid$/.test(email||'')) return '';
  const bytes=email.slice(1,email.indexOf('@')).match(/../g).map(c=>parseInt(c,16));
  const id=bytes[0]===1?new TextDecoder().decode(new Uint8Array(bytes.slice(1))):String.fromCharCode(...bytes.map(n=>n>0xa0?n+0xd60:n));
  return id && studentEmail(id)===email?id:'';
}
// "ชื่อ (รหัส)" without the code at the end. studentKey leaves no " (" inside a code.
const withoutCode=name=>name.replace(/ \((?:(?! \()[^])*\)$/,'');
async function recordPractice(game,points,element) {
  const note=document.createElement('p');
  note.setAttribute('role','status');
  note.dataset.practiceNote='';
  element.after(note);
  try {
    const user=await authReady;
    if (!user || !decodeId(user.email)) {
      note.textContent='โหมดฝึกเล่น · เข้าสู่ระบบนักเรียนก่อนเล่นเพื่อบันทึกผล';
      return;
    }
    note.textContent='กำลังบันทึกผลฝึก…';
    await mngDB.collection('practice').add({uid:user.uid,game,points,at:serverTime()});
    note.textContent='บันทึกผลฝึกแล้ว';
  } catch {note.textContent='บันทึกผลฝึกไม่ได้ กรุณาตรวจอินเทอร์เน็ต';}
}
