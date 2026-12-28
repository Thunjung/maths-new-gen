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
function studentEmail(id) {
  return 's'+Array.from(id,c=>c.charCodeAt(0).toString(16)).join('')+'@mng-maths-new-gen.invalid';
}
function decodeId(email) {
  if (!/^s(?:[0-9a-f]{2}){1,24}@mng-maths-new-gen\.invalid$/.test(email||'')) return '';
  const id=String.fromCharCode(...email.slice(1,email.indexOf('@')).match(/../g).map(c=>parseInt(c,16)));
  return /^[A-Z0-9][A-Z0-9._-]{0,23}$/.test(id)?id:'';
}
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
