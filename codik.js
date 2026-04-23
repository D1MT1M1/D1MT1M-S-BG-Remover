
const API_ENDPOINT = 'https://d1mt1m-my-bg-remover.hf.space/remove-bg';


const DEMO_MODE = false;



const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const previewContainer = document.getElementById('previewContainer');
const previewImage = document.getElementById('previewImage');
const removeFileBtn = document.getElementById('removeFile');
const fileName = document.getElementById('fileName');
const startBtn = document.getElementById('startBtn');
const progressSection = document.getElementById('progressSection');
const progressFill = document.getElementById('progressFill');
const progressPercent = document.getElementById('progressPercent');
const progressStatus = document.getElementById('progressStatus');
const resultSection = document.getElementById('resultSection');
const originalImage = document.getElementById('originalImage');
const resultImage = document.getElementById('resultImage');
const downloadBtn = document.getElementById('downloadBtn');
const newImageBtn = document.getElementById('newImageBtn');



let currentFile = null;
let isProcessing = false;


['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    document.body.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

uploadZone.addEventListener('dragenter', handleDragEnter, false);
uploadZone.addEventListener('dragover', handleDragOver, false);
uploadZone.addEventListener('dragleave', handleDragLeave, false);
uploadZone.addEventListener('drop', handleDrop, false);

function handleDragEnter(e) {
    uploadZone.classList.add('dragover');
}

function handleDragOver(e) {
    uploadZone.classList.add('dragover');
}

function handleDragLeave(e) {
    if (e.relatedTarget && !uploadZone.contains(e.relatedTarget)) {
        uploadZone.classList.remove('dragover');
    }
}

function handleDrop(e) {
    uploadZone.classList.remove('dragover');
    
    const dt = e.dataTransfer;
    const files = dt.files;
    
    if (files.length > 0) {
        handleFile(files[0]);
    }
}


uploadZone.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
});


function handleFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        showNotification('Пожалуйста, выберите изображение (JPG, PNG, WEBP)', 'error');
        return;
    }
    
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
        showNotification('Размер файла не должен превышать 10MB', 'error');
        return;
    }
    
    currentFile = file;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        previewImage.src = e.target.result;
        originalImage.src = e.target.result;
        fileName.textContent = file.name;
        
        uploadZone.style.display = 'none';
        previewContainer.style.display = 'block';
        
        startBtn.disabled = false;
    };
    reader.readAsDataURL(file);
}

removeFileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resetUpload();
});


function resetUpload() {
    currentFile = null;
    fileInput.value = '';
    previewImage.src = '';
    
    uploadZone.style.display = 'block';
    previewContainer.style.display = 'none';
    
    startBtn.disabled = true;
}



startBtn.addEventListener('click', async () => {
    if (!currentFile || isProcessing) return;
    
    if (DEMO_MODE) {
        await processImageDemo();
    } else {
        await processImageReal();
    }
});


async function processImageDemo() {
    isProcessing = true;
    startBtn.disabled = true;
    
    progressSection.style.display = 'block';
    resultSection.style.display = 'none';
    
    const stages = [
        { percent: 15, status: 'Загрузка изображения...', delay: 500 },
        { percent: 35, status: 'Анализ изображения...', delay: 800 },
        { percent: 55, status: 'Обнаружение объектов...', delay: 1000 },
        { percent: 75, status: 'Удаление фона...', delay: 1200 },
        { percent: 90, status: 'Финальная обработка...', delay: 800 },
        { percent: 100, status: 'Готово!', delay: 500 }
    ];
    
    for (const stage of stages) {
        await updateProgress(stage.percent, stage.status);
        await sleep(stage.delay);
    }
    
    resultImage.src = previewImage.src;
    
    progressSection.style.display = 'none';
    resultSection.style.display = 'block';
    
    isProcessing = false;
}


async function processImageReal() {
    isProcessing = true;
    startBtn.disabled = true;
    
    progressSection.style.display = 'block';
    resultSection.style.display = 'none';
    
    const formData = new FormData();
    formData.append('file', currentFile);
    
    try {
        updateProgress(10, 'Подключение к Hugging Face...');
        
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            body: formData
        });
        
        updateProgress(50, 'Нейросеть удаляет фон...');
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Ошибка сервера: ${response.status}. ${errorText}`);
        }
        
        const imageBlob = await response.blob();
        
        updateProgress(90, 'Финальная отрисовка...');
        
        const imageObjectURL = URL.createObjectURL(imageBlob);
        resultImage.src = imageObjectURL;
        
        downloadBtn.onclick = () => {
            const link = document.createElement('a');
            link.href = imageObjectURL;
            link.download = 'no-bg-' + currentFile.name;
            link.click();
        };

        await updateProgress(100, 'Готово!');
        await sleep(300);
        
        progressSection.style.display = 'none';
        resultSection.style.display = 'block';
        
    } catch (error) {
        console.error('Error:', error);
        showNotification('Ошибка: ' + error.message, 'error');
        resetProcessing();
    }
    
    isProcessing = false;
}

function updateProgress(percent, status) {
    return new Promise(resolve => {
        progressFill.style.width = percent + '%';
        progressPercent.textContent = percent + '%';
        if (status) {
            progressStatus.textContent = status;
        }
        
        setTimeout(resolve, 50);
    });
}


function resetProcessing() {
    isProcessing = false;
    startBtn.disabled = false;
    progressSection.style.display = 'none';
    updateProgress(0, 'Ожидание...');
}


downloadBtn.addEventListener('click', () => {
    if (!resultImage.src) return;
    
    const link = document.createElement('a');
    link.href = resultImage.src;
    link.download = 'removed-bg-' + Date.now() + '.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

newImageBtn.addEventListener('click', () => {
    resetUpload();
    resultSection.style.display = 'none';
    progressSection.style.display = 'none';
    updateProgress(0, 'Ожидание...');
});






function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}




function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 16px 32px;
        border-radius: 12px;
        font-weight: 500;
        z-index: 1000;
        animation: slideDown 0.3s ease;
        ${type === 'error' ? 'background: #ef4444; color: white;' : ''}
        ${type === 'success' ? 'background: #22c55e; color: white;' : ''}
        ${type === 'info' ? 'background: #3b82f6; color: white;' : ''}
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}



const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    @keyframes slideUp {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
    }
`;
document.head.appendChild(notificationStyles);



console.log('BG Remover Pro initialized');
console.log('Demo mode:', DEMO_MODE);
console.log('API Endpoint:', API_ENDPOINT);

if (!DEMO_MODE) {
    fetch(API_ENDPOINT, { method: 'HEAD' })
        .then(() => console.log('Backend is reachable'))
        .catch(() => console.warn('Backend is not reachable at', API_ENDPOINT));
}
