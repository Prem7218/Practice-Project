
interface TodoItem {
    id: string;
    description: string;
    dueDate: string | null;
    completed: boolean;
}

const STORAGE_KEY = 'todoList';

const form = document.getElementById('task-form') as HTMLFormElement;
const taskInput = document.getElementById('task-input') as HTMLInputElement;
const dueDateInput  = document.getElementById('due-date-input') as HTMLInputElement;
const taskList = document.getElementById('task-list') as HTMLUListElement;
const emptyMessage = document.getElementById('empty-message') as HTMLParagraphElement;

function updateEmptyMessage(): void {
    emptyMessage.hidden = taskList.children.length > 0;
}

function getAllTasks(): TodoItem[] {
    try {
        const storedTasks = localStorage.getItem(STORAGE_KEY);
        return storedTasks ? JSON.parse(storedTasks) as TodoItem[] : [];

    } catch(error) {
        console.error('Error reading tasks:', error);
        return [];
    }
}

function saveAllTasks(tasks: TodoItem[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function createTaskElement(task: TodoItem) : HTMLLIElement {

    const item = document.createElement('li');
    item.className = 'task-item';
    item.id = task.id;

    if(task.completed) {
        item.classList.add('completed');
    }

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;

    checkbox.setAttribute(
        'aria-label', 
        `Mark ${task.description} as complete`
    );

    checkbox.addEventListener('change', () => {
        const tasks = getAllTasks();

        const updatedTasks = tasks.map((existingTask) => {
            if(existingTask.id === task.id) {
                return {
                    ...existingTask,
                    completed: checkbox.checked
                };
            }
            return existingTask;
        });

        saveAllTasks(updatedTasks);

        item.classList.toggle('completed', checkbox.checked);
    });

    const details = document.createElement('div');
    details.className = 'task-details';

    const name = document.createElement('span');
    name.className = 'task-name';
    name.textContent = task.description;

    details.appendChild(name);

    if (task.dueDate) {

        const date = document.createElement('span');
        date.className = 'task-date';

        date.textContent = 
            `Due: ${new Date(`${task.dueDate}T00:00:00`).toLocaleDateString()}`;
        
        details.appendChild(date);
    }

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = 'Delete';

    deleteButton.addEventListener('click', () => {

        const tasks = getAllTasks();

        const updatedTasks = tasks.filter(
            (existingTask) => existingTask.id !== task.id
        );

        saveAllTasks(updatedTasks);

        item.remove();

        updateEmptyMessage();
    });

    item.append(checkbox, details, deleteButton);

    return item;
}

function renderTasks(): void {
    const tasks = getAllTasks();

    taskList.innerHTML = '';

    tasks.forEach((task) => {
        const item = createTaskElement(task);
        taskList.appendChild(item);
    });

    updateEmptyMessage();
}

form.addEventListener('submit', (event: SubmitEvent): void => {
    event.preventDefault();
    
    const description = taskInput.value.trim();
    const dueDate = dueDateInput.value;
    
    if (!description) {
        alert('Please enter a task name.');
        return;
    }

    const newTask: TodoItem = {
        id: `task-${crypto.randomUUID()}`,
        description,
        dueDate: dueDate || null,
        completed: false
    };

    const tasks = getAllTasks();

    tasks.push(newTask);

    saveAllTasks(tasks);

    const item = createTaskElement(newTask);

    taskList.appendChild(item);

    updateEmptyMessage();

    form.reset();

    taskInput.focus();
});

// Load tasks when application starts
function loadTasks(): void {
    renderTasks();
}

loadTasks();