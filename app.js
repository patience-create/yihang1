let deferredPrompt = null;
let editId = null;
let list = JSON.parse(localStorage.getItem("eventList")) || [];
let triggeredIds = new Set();
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent);
const isAndroid = /Android/.test(navigator.userAgent);
let isCapacitor = false;
let LocalNotifications = null;

// 检测是否在Capacitor打包的App里面
async function initCapacitor() {
  try {
    const { Capacitor } = await import('https://unpkg.com/@capacitor/core@latest/dist/esm/index.js');
    isCapacitor = Capacitor.isNativePlatform();
    if(isCapacitor){
      const { LocalNotifications: LN } = await import('https://unpkg.com/@capacitor/local-notifications@latest/dist/esm/index.js');
      LocalNotifications = LN;
      // 请求安卓通知权限
      const perm = await LocalNotifications.requestPermissions();
      console.log("通知权限：", perm);
    }
  } catch(e){
    console.log("不是Capacitor环境，网页模式");
  }
}

// 动态修改按钮文字和点击事件
function setupInstallButton(){
  const btn = document.getElementById("installBtn");
  if(isCapacitor){
    btn.innerText = "✅ 已安装App";
    btn.disabled = true;
    return;
  }
  if(isAndroid){
    btn.innerText = "📥 下载APK安装包";
    btn.onclick = ()=>{
      // 等后面打包好apk，把这里换成你的apk在github的直链
      window.open("https://patience-create.github.io/yihang/yihang.apk");
    }
  }else if(isIOS){
    btn.innerText = "📥 添加到主屏幕";
    btn.onclick = ()=>{
      alert("🍎 iPhone安装教程：\n点Safari底部【分享】→【添加到主屏幕】");
    }
  }else{
    // 电脑Chrome：PWA安装
    btn.innerText = "📥 安装PWA到桌面";
    window.addEventListener("beforeinstallprompt", (e)=>{
      e.preventDefault();
      deferredPrompt = e;
    });
    btn.onclick = async ()=>{
      if(!deferredPrompt) return alert("当前浏览器不支持PWA安装");
      deferredPrompt.prompt();
      const {outcome} = await deferredPrompt.userChoice;
      deferredPrompt = null;
    }
  }
}

// 【重点】创建提醒：自动判断用原生通知(APK) / 网页通知
async function createReminder(ev){
  const remindTime = new Date(ev.remindTime).getTime();
  const now = Date.now();
  if(remindTime <= now) return;
  if(isCapacitor && LocalNotifications){
    // Capacitor原生定时通知！App关掉也能响
    await LocalNotifications.schedule({
      notifications: [{
        id: Number(ev.id),
        title: "一航记事本提醒",
        body: ev.title,
        schedule: { at: new Date(ev.remindTime) }
      }]
    })
  }else{
    // 网页模式：轮询+网页通知
    if(Notification.permission !== "granted") await Notification.requestPermission();
  }
}

// 保存事件
document.getElementById("save").onclick = async ()=>{
  const title = document.getElementById("title").value.trim();
  const eventTime = document.getElementById("eventTime").value;
  const remindTime = document.getElementById("remindTime").value;
  if(!title || !eventTime || !remindTime) return alert("名称、事件时间、提醒时间都要填！");

  if(editId){
    const idx = list.findIndex(x=>x.id===editId);
    list[idx] = {...list[idx], title, eventTime, remindTime};
  }else{
    const newItem = {id:Date.now()+"", title, eventTime, remindTime};
    list.push(newItem);
    await createReminder(newItem);
  }
  save();
  render();
  modal.style.display="none";
}

// 倒计时渲染
function render(type="future", keyword=""){
  const wrap = document.getElementById("list");
  wrap.innerHTML = "";
  const now = Date.now();
  let filter = list.filter(ev=>{
    const t = new Date(ev.eventTime).getTime();
    return type === "future" ? t >= now : t < now;
  });
  if(keyword) filter = filter.filter(x=>x.title.includes(keyword));

  filter.forEach(ev=>{
    const target = new Date(ev.eventTime).getTime();
    const diff = target - now;
    let timeText = "";
    if(diff >= 0){
      const d = Math.floor(diff/86400000);
      const h = Math.floor((diff%86400000)/3600000);
      const m = Math.floor((diff%3600000)/60000);
      const s = Math.floor((diff%60000)/1000);
      timeText = `${d}天 ${h}时 ${m}分 ${s}秒`;
    }else{
      const dd = Math.abs(diff);
      const d = Math.floor(dd/86400000);
      const h = Math.floor((dd%86400000)/3600000);
      const m = Math.floor((dd%3600000)/60000);
      const s = Math.floor((dd%60000)/1000);
      timeText = `已过去 ${d}天 ${h}时 ${m}分 ${s}秒`;
    }
    const div = document.createElement("div");
    div.className="item";
    div.innerHTML = `
      <h4>${ev.title}</h4>
      <p>目标时间：${ev.eventTime}</p>
      <p>提醒时间：${ev.remindTime || "无"}</p>
      <p style="color:#2266dd;font-weight:bold">${timeText}</p>
      <div class="item-actions">
        <button data-id="${ev.id}" class="edit">编辑</button>
        <button data-id="${ev.id}" class="del">删除</button>
      </div>
    `;
    wrap.appendChild(div);
  })
  document.querySelectorAll(".edit").forEach(b=>b.onclick=()=>openEdit(b.dataset.id));
  document.querySelectorAll(".del").forEach(b=>b.onclick=()=>delItem(b.dataset.id));
}

function openEdit(id){
  const item = list.find(x=>x.id===id);
  editId = id;
  document.getElementById("title").value = item.title;
  document.getElementById("eventTime").value = item.eventTime;
  document.getElementById("remindTime").value = item.remindTime || "";
  modal.style.display="flex";
}
async function delItem(id){
  if(isCapacitor && LocalNotifications){
    await LocalNotifications.cancel({notifications: [{id:Number(id)}]});
  }
  list = list.filter(x=>x.id!==id);
  save();render();
}
function save(){
  localStorage.setItem("eventList", JSON.stringify(list));
}

// 弹窗
const modal = document.getElementById("modal");
document.getElementById("addBtn").onclick = ()=>{
  editId=null;
  document.getElementById("title").value="";
  document.getElementById("eventTime").value="";
  document.getElementById("remindTime").value="";
  modal.style.display="flex";
}
document.getElementById("cancel").onclick = ()=>modal.style.display="none";

// 标签切换
document.querySelectorAll(".tab").forEach(tab=>{
  tab.onclick = ()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
    tab.classList.add("active");
    render(tab.dataset.type, document.getElementById("search").value);
  }
})
document.getElementById("search").oninput = e=>{
  const activeTab = document.querySelector(".tab.active");
  render(activeTab.dataset.type, e.target.value);
}

// 网页模式轮询提醒
function checkWebRemind(){
  if(isCapacitor) return;
  const now = Date.now();
  list.forEach(ev=>{
    if(!ev.remindTime) return;
    const rt = new Date(ev.remindTime).getTime();
    if(now >= rt && !triggeredIds.has(ev.id)){
      triggeredIds.add(ev.id);
      if(Notification.permission === "granted"){
        new Notification("一航记事本提醒", {body: ev.title, icon:"icon-192.png"});
      }
    }
  })
}
setInterval(checkWebRemind, 30000);

// 初始化
(async function init(){
  await initCapacitor();
  setupInstallButton();
  render();
  setInterval(()=>{
    const activeTab = document.querySelector(".tab.active");
    render(activeTab.dataset.type, document.getElementById("search").value);
  },1000);
})();
