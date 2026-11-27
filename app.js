const installBtn = document.getElementById('installBtn');
const guideModal = document.getElementById('guideModal');
const guideCloseBtn = document.getElementById('guideCloseBtn');
const STORAGE_KEY = 'yihang_events';
const COUNT_KEY = 'yihang_download_count';
let events = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let currentTab = 'future';
let editingId = null;
let timer = null;
const eventList = document.getElementById('event-list');
const searchInput = document.getElementById('search-input');
const modal = document.getElementById('modal');
const addBtn = document.getElementById('add-btn');
const cancelBtn = document.getElementById('cancel-btn');
const saveBtn = document.getElementById('save-btn');
const eventTitle = document.getElementById('event-title');
const eventTime = document.getElementById('event-time');
const modalTitle = document.getElementById('modal-title');
const tabBtns = document.querySelectorAll('.tab-btn');
const countDom = document.getElementById('count');

// 下载次数
let downloadCount = Number(localStorage.getItem(COUNT_KEY)) || 0;
countDom.innerText = downloadCount;

// 初始化
init();
function init() {
  renderEvents();
  startTimer();
  bindEvents();
}

// 绑定事件
function bindEvents() {
  // 安装按钮
  installBtn.addEventListener('click', onInstallClick);
  guideCloseBtn.addEventListener('click', () => guideModal.classList.remove('show'));

  // 新增弹窗
  addBtn.onclick = () => openModal();
  cancelBtn.onclick = () => modal.classList.remove('show');
  saveBtn.onclick = saveEvent;

  // 标签切换
  tabBtns.forEach(btn => {
    btn.onclick = () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTab = btn.dataset.type;
      renderEvents();
    }
  })
  // 搜索
  searchInput.oninput = renderEvents;
}

// 打开弹窗
function openModal(data = null) {
  modal.classList.add('show');
  if(data){
    modalTitle.innerText = '编辑事件';
    eventTitle.value = data.title;
    eventTime.value = data.time;
    editingId = data.id;
  }else{
    modalTitle.innerText = '新增事件';
    eventTitle.value = '';
    eventTime.value = '';
    editingId = null;
  }
}

// 保存事件
function saveEvent() {
  const title = eventTitle.value.trim();
  const time = eventTime.value;
  if(!title || !time) return alert('请填写完整');
  if(editingId){
    const idx = events.findIndex(e=>e.id===editingId);
    events[idx].title = title;
    events[idx].time = time;
  }else{
    events.push({
      id: Date.now(),
      title,
      time
    })
  }
  saveData();
  modal.classList.remove('show');
  renderEvents();
}

// 保存本地
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

// 删除
function delEvent(id) {
  if(!confirm('确定删除？')) return;
  events = events.filter(e=>e.id !== id);
  saveData();
  renderEvents();
}

// 渲染列表
function renderEvents() {
  const kw = searchInput.value.trim().toLowerCase();
  const now = Date.now();
  let list = events.filter(item=> item.title.toLowerCase().includes(kw));
  list = list.sort((a,b)=> new Date(a.time)-new Date(b.time));
  if(currentTab === 'future'){
    list = list.filter(e=> new Date(e.time).getTime() > now);
  }else{
    list = list.filter(e=> new Date(e.time).getTime() <= now);
  }
  let html = '';
  list.forEach(item=>{
    const t = new Date(item.time).getTime();
    const diff = Math.abs(t - now);
    const day = Math.floor(diff/(1000*60*60*24));
    const h = Math.floor((diff%(1000*60*60*24))/(1000*60*60));
    const m = Math.floor((diff%(1000*60*60))/(1000*60));
    const s = Math.floor((diff%(1000*60))/1000);
    html += `
    <div class="event-item">
      <div class="event-head">
        <div class="event-name">${item.title}</div>
        <div class="event-ops">
          <button class="btn-edit" onclick='openModal(${JSON.stringify(item)})'>编辑</button>
          <button class="btn-del" onclick='delEvent(${item.id})'>删除</button>
        </div>
      </div>
      <div class="event-time-info">目标时间: ${item.time.replace('T',' ')}</div>
      <div class="event-count">${day}天 ${h}时 ${m}分 ${s}秒</div>
    </div>
    `
  })
  eventList.innerHTML = html;
}

// 定时器
function startTimer() {
  if(timer) clearInterval(timer);
  timer = setInterval(renderEvents,1000);
}

// ========== PWA安装逻辑 ==========
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault();
  deferredPrompt = e;
});
async function onInstallClick() {
  if(deferredPrompt){
    deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    if(outcome === 'accepted'){
      downloadCount++;
      localStorage.setItem(COUNT_KEY,downloadCount);
      countDom.innerText = downloadCount;
      alert('安装成功！');
    }
    deferredPrompt = null;
  }else{
    guideModal.classList.add('show');
  }
}
window.addEventListener('appinstalled', ()=>{
  installBtn.style.display = 'none';
});
