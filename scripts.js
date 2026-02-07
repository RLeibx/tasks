let tasks = JSON.parse(localStorage.getItem('flow_tasks')) || [];
let draggedItemIndex = null;
let contexts = JSON.parse(localStorage.getItem('flow_contexts')) || [{id: 'default', name: 'Geral'}];
let currentTabId = localStorage.getItem('current_tab') || 'default';
const input = document.getElementById('quick-input');
const container = document.getElementById('task-list');

function exportToMarkdown() {
    if (tasks.length === 0) {
        alert("Não há tarefas para exportar!");
        return;
    }
    let mdContent = "# Minhas Tarefas - TaskNinja\n\n";
    tasks.forEach(task => {
        const status = task.status === 'done' ? '[x]' : '[ ]';
        mdContent += `### ${status} ${task.title}\n`;
        if (task.description) {
            mdContent += `${task.description}\n`;
        }
        mdContent += `\n---\n\n`;
    });
    const now = new Date();
    const dateTime = now.toISOString().slice(0, 16).replace(/[:T]/g, '');
    const fileName = `flowtasks_${dateTime}.md`;
    const blob = new Blob([mdContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
}

function autoResize(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
}

function updateProgress() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'done').length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    document.getElementById('progress-text').innerText = `${completed} de ${total} atividades concluídas`;
    const fill = document.getElementById('progress-fill');
    fill.style.width = `${percentage}%`;
    const colors = { danger: '#ff4d4d', warning: '#ffad33', done: '#00cc66' };
    if (percentage <= 40) fill.style.background = colors.danger;
    else if (percentage <= 75) fill.style.background = colors.warning;
    else fill.style.background = percentage === 100 ? 'linear-gradient(90deg, #6366f1, #00cc66)' : colors.done;
}

function render() {
    container.innerHTML = '';
    const filteredTasks = tasks.filter(t => t.tabId === currentTabId);
    filteredTasks.forEach((task, index) => {
        const card = document.createElement('div');
        card.className = `card ${task.status}`;
        card.draggable = true;
        card.dataset.id = task.id;
        card.dataset.index = index;
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragover', handleDragOver);
        card.addEventListener('dragleave', handleDragLeave);
        card.addEventListener('drop', handleDrop);
        card.addEventListener('dragend', handleDragEnd);
        card.innerHTML = `
            <div class="drag-handle" draggable="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="19" r="1"></circle>
                    <circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="19" r="1"></circle>
                </svg>
            </div>
            <div class="card-content">
                <div class="card-header">
                    <div class="title-wrapper" id="title-container-${task.id}">
                        <h3 class="card-title">${task.title}</h3>
                    </div>
                    <div class="card-actions">
                        <span class="status-badge" onclick="toggleStatus(${task.id}, event)">
                            ${task.status === 'done' ? 'Concluído' : 'Pendente'}
                        </span>
                        <button class="icon-btn edit-btn" onclick="editTitle(${task.id}, event)" title="Editar">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
                            </svg>
                        </button>
                        <button class="icon-btn delete-btn" onclick="deleteTask(${task.id}, event)" title="Excluir">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                            </svg>
                        </button>
                        <button class="icon-btn expand-btn" onclick="toggleExpand(${task.id}, event)" title="Expandir">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="expand-icon">
                                <path d="M6 9l6 6 6-6"></path>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="description-container">
                    <textarea id="desc-${task.id}" class="card-desc-input" placeholder="Detalhes..." draggable="false">${task.description || ''}</textarea>
                </div>
            </div>
        `;
        container.appendChild(card);
        const textarea = card.querySelector(`#desc-${task.id}`);
        autoResize(textarea);
        textarea.addEventListener('input', (e) => autoResize(e.target));
        textarea.addEventListener('blur', () => {
            task.description = textarea.value.trim();
            localStorage.setItem('flow_tasks', JSON.stringify(tasks));
        });
    });
    updateProgress();
}

function toggleExpand(id, e) {
    if (e) e.stopPropagation();
    const card = document.querySelector(`.card[data-id="${id}"]`);
    card.classList.toggle('expanded');
    
    if (card.classList.contains('expanded')) {
        const tx = card.querySelector('textarea');
        setTimeout(() => autoResize(tx), 10);
    }
}

function editTitle(id, e) {
    e.stopPropagation();
    const container = document.getElementById(`title-container-${id}`);
    const titleEl = container.querySelector('.card-title');
    const currentTitle = titleEl.innerText;
    const inputField = document.createElement('input');
    inputField.type = 'text';
    inputField.className = 'edit-title-input';
    inputField.value = currentTitle;
    inputField.draggable = false;
    container.innerHTML = '';
    container.appendChild(inputField);
    inputField.focus();
    const saveTitle = () => {
        const newTitle = inputField.value.trim() || currentTitle;
        tasks = tasks.map(t => t.id === id ? { ...t, title: newTitle } : t);
        save();
    };
    inputField.onblur = saveTitle;
    inputField.onkeydown = (ev) => {
        if (ev.key === 'Enter') saveTitle();
        if (ev.key === 'Escape') render();
    };
}

function toggleStatus(id, e) {
    e.stopPropagation();
    tasks = tasks.map(t => {
        if (t.id === id) t.status = t.status === 'done' ? 'todo' : 'done';
        return t;
    });
    const todoTasks = tasks.filter(t => t.status !== 'done');
    const doneTasks = tasks.filter(t => t.status === 'done');
    const updatedTask = tasks.find(t => t.id === id);
    if (updatedTask.status === 'done') {
        const otherDone = doneTasks.filter(t => t.id !== id);
        tasks = [...todoTasks, updatedTask, ...otherDone];
    } else {
        const otherTodo = todoTasks.filter(t => t.id !== id);
        tasks = [updatedTask, ...otherTodo, ...doneTasks];
    }
    save();
}

function editTitle(id, e) {
    e.stopPropagation();
    const container = document.getElementById(`title-container-${id}`);
    const currentTitle = container.querySelector('.card-title').innerText;
    container.innerHTML = `<input type="text" draggable="false" class="edit-title-input" value="${currentTitle}">`;
    const input = container.querySelector('input');
    input.focus();
    const saveTitle = () => {
        const newTitle = input.value.trim() || currentTitle;
        tasks = tasks.map(t => t.id === id ? { ...t, title: newTitle } : t);
        save();
    };
    input.onblur = saveTitle;
    input.onkeydown = (event) => {
        if (event.key === 'Enter') saveTitle();
        if (event.key === 'Escape') render();
    };
}

function deleteTask(id, e) {
    e.stopPropagation();
    const btn = e.currentTarget;
    if (btn.classList.contains('confirm-delete')) {
        tasks = tasks.filter(t => t.id !== id);
        save();
    } else {
        btn.classList.add('confirm-delete');
        setTimeout(() => { btn.classList.remove('confirm-delete'); }, 3000);
    }
}

function attachDescriptionListeners() {
    document.querySelectorAll('.card-desc-input').forEach(textarea => {
        textarea.addEventListener('blur', () => {
            const taskId = parseInt(textarea.id.replace('desc-', ''));
            const task = tasks.find(t => t.id === taskId);
            if (task) {
                task.description = textarea.value.trim();
                localStorage.setItem('flow_tasks', JSON.stringify(tasks));
            }
        });
    });
}

function handleDragStart(e) {
    const handle = e.target.closest('.drag-handle');
    if (!handle) { e.preventDefault(); return; }
    draggedItemIndex = this.dataset.index;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    e.preventDefault();
    this.classList.add('drag-over');
}

function handleDragLeave() { this.classList.remove('drag-over'); }

function handleDrop(e) {
    e.preventDefault();
    this.classList.remove('drag-over');
    const targetIndex = this.dataset.index;
    if (draggedItemIndex !== targetIndex) {
        const movedItem = tasks.splice(draggedItemIndex, 1)[0];
        tasks.splice(targetIndex, 0, movedItem);
        save();
    }
}

function handleDragEnd() {
    this.classList.remove('dragging');
    document.querySelectorAll('.card').forEach(c => c.classList.remove('drag-over'));
    draggedItemIndex = null;
}

function addTask(rawText) {
    if (!rawText.trim()) return;
    const lines = rawText.split('\n');
    const newTask = {
        id: Date.now(),
        tabId: currentTabId,
        title: lines[0].trim(),
        description: lines.slice(1).join('\n').trim(),
        status: 'todo'
    };
    tasks.unshift(newTask);
    input.value = '';
    autoResize(input);
    save();
}

const save = () => {
    localStorage.setItem('flow_tasks', JSON.stringify(tasks));
    render();
};

function renderTabs() {
    const container = document.getElementById('tabs-list');
    container.innerHTML = contexts.map(ctx => `
        <div class="tab-item ${ctx.id === currentTabId ? 'active' : ''}" onclick="switchTab('${ctx.id}')">
            <span>${ctx.name}</span>
            ${ctx.id !== 'default' ? `
                <span class="delete-tab-btn" onclick="deleteTab(event, '${ctx.id}')">✕</span>
            ` : ''}
        </div>
    `).join('');
}


function scrollTabs(amount) {
    const container = document.getElementById('tabs-list');
    container.scrollBy({ left: amount, behavior: 'smooth' });
}

function deleteTab(event, id) {
    event.stopPropagation();
    if (confirm(`Excluir o contexto "${contexts.find(c => c.id === id).name}" e todas as suas tarefas?`)) {
        tasks = tasks.filter(t => t.tabId !== id);
        contexts = contexts.filter(c => c.id !== id);
        if (currentTabId === id) currentTabId = 'default';
        localStorage.setItem('flow_contexts', JSON.stringify(contexts));
        localStorage.setItem('flow_tasks', JSON.stringify(tasks));
        renderTabs();
        render();
    }
}

function switchTab(id) {
    currentTabId = id;
    localStorage.setItem('current_tab', id);
    renderTabs();
    render();
}

document.getElementById('add-tab-btn').onclick = () => {
    const name = prompt("Nome do novo contexto:");
    if (name) {
        const newCtx = { id: 'ctx_' + Date.now(), name: name };
        contexts.push(newCtx);
        localStorage.setItem('flow_contexts', JSON.stringify(contexts));
        switchTab(newCtx.id);
    }
};

input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        addTask(input.value);
    }
});

document.querySelectorAll('.task-input').forEach(textarea => {
    textarea.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight) + 'px';
    });
});

render();
renderTabs();