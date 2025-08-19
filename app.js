// Config Firebase
const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "caixas18-08.firebaseapp.com",
  projectId: "caixas18-08",
  storageBucket: "caixas18-08.appspot.com",
  messagingSenderId: "SENDER_ID",
  appId: "APP_ID"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Admins
const admins = ["70029", "6266", "4144"];

function getMatriculaFromUser(user) {
  if (!user || !user.email) return null;
  return user.email.split("@")[0];
}

function mostrarCadastro(){document.getElementById("loginDiv").style.display="none";document.getElementById("cadastroDiv").style.display="block";}
function mostrarLogin(){document.getElementById("cadastroDiv").style.display="none";document.getElementById("loginDiv").style.display="block";}

async function cadastrar(){
  const matricula=document.getElementById("novaMatricula").value;
  const nome=document.getElementById("novoNome").value;
  const senha=document.getElementById("novaSenha").value;
  const email=`${matricula}@movebuss.local`;
  try{
    await auth.createUserWithEmailAndPassword(email,senha);
    await db.collection("usuarios").doc(auth.currentUser.uid).set({matricula:matricula,nome:nome});
    alert("Usuário cadastrado!");
    mostrarLogin();
  }catch(e){alert("Erro: "+e.message);}
}

async function login(){
  const email=document.getElementById("email").value;
  const senha=document.getElementById("senha").value;
  try{
    await auth.signInWithEmailAndPassword(email,senha);
  }catch(e){alert("Erro: "+e.message);}
}

function logout(){auth.signOut();}

auth.onAuthStateChanged(user=>{
  if(user){
    document.getElementById("loginDiv").style.display="none";
    document.getElementById("cadastroDiv").style.display="none";
    document.getElementById("appDiv").style.display="block";
    const matricula=getMatriculaFromUser(user);
    document.getElementById("userMatricula").textContent=matricula;
    if(admins.includes(matricula)){
      document.getElementById("relatorioFormDiv").style.display="block";
    }else{
      document.getElementById("relatorioFormDiv").style.display="none";
    }
    carregarRelatorios();
  }else{
    document.getElementById("loginDiv").style.display="block";
    document.getElementById("appDiv").style.display="none";
  }
});

async function salvarRelatorio(){
  const user=auth.currentUser;
  const matriculaUser=getMatriculaFromUser(user);
  if(!admins.includes(matriculaUser)){alert("Sem permissão.");return;}
  const dataCaixa=document.getElementById("dataCaixa").value;
  const valor=document.getElementById("valor").value;
  const matriculaRelatorio=document.getElementById("matriculaRelatorio").value;
  if(!dataCaixa||!valor||!matriculaRelatorio){alert("Preencha tudo.");return;}
  try{
    await db.collection("relatorios").add({
      dataCaixa:dataCaixa,
      valor:parseFloat(valor),
      matricula:matriculaRelatorio,
      criadoEm:new Date()
    });
    alert("Relatório salvo!");
    document.getElementById("relatorioForm").reset();
    carregarRelatorios();
  }catch(e){console.error(e);alert("Erro ao salvar.");}
}

async function carregarRelatorios(){
  const user=auth.currentUser;
  const matriculaUser=getMatriculaFromUser(user);
  let query=db.collection("relatorios").orderBy("dataCaixa","desc");
  if(!admins.includes(matriculaUser)){
    query=query.where("matricula","==",matriculaUser).limit(30);
  }else{
    query=query.limit(100);
  }
  try{
    const snapshot=await query.get();
    const lista=document.getElementById("listaRelatorios");
    lista.innerHTML="";
    let soma=0;
    snapshot.forEach(doc=>{
      const r=doc.data();
      const li=document.createElement("li");
      li.textContent=`📅 ${r.dataCaixa} | 💰 R$ ${r.valor.toFixed(2)} | 👤 Matrícula: ${r.matricula}`;
      lista.appendChild(li);
      soma+=r.valor;
    });
    document.getElementById("resumoRecebedor").textContent="Total do mês: R$ "+soma.toFixed(2);
  }catch(e){console.error("Erro ao carregar:",e);alert("Erro ao carregar relatórios.");}
}
