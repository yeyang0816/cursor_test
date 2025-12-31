// グローバル変数
let uploadedFiles = [];
let analysisData = {
    totalHours: 0,
    avgHours: 0,
    timeData: [],
    issues: {},
    insights: {}
};
let timeChart = null;

// DOM要素の取得
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const analysisSection = document.getElementById('analysisSection');
const totalHoursEl = document.getElementById('totalHours');
const avgHoursEl = document.getElementById('avgHours');
const fileCountEl = document.getElementById('fileCount');
const issuesContent = document.getElementById('issuesContent');
const insightsContent = document.getElementById('insightsContent');

// ファイルアップロード関連のイベント
uploadArea.addEventListener('click', () => fileInput.click());
uploadArea.addEventListener('dragover', handleDragOver);
uploadArea.addEventListener('dragleave', handleDragLeave);
uploadArea.addEventListener('drop', handleDrop);
fileInput.addEventListener('change', handleFileSelect);

function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files).filter(file => file.name.endsWith('.md'));
    processFiles(files);
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files).filter(file => file.name.endsWith('.md'));
    processFiles(files);
}

async function processFiles(files) {
    for (const file of files) {
        if (uploadedFiles.find(f => f.name === file.name)) continue;
        
        const text = await file.text();
        uploadedFiles.push({ name: file.name, content: text });
    }
    
    updateFileList();
    analyzeData();
}

function updateFileList() {
    fileList.innerHTML = '';
    uploadedFiles.forEach((file, index) => {
        const tag = document.createElement('div');
        tag.className = 'file-tag';
        tag.innerHTML = `
            <span>${file.name}</span>
            <button class="remove-btn" onclick="removeFile(${index})">×</button>
        `;
        fileList.appendChild(tag);
    });
}

function removeFile(index) {
    uploadedFiles.splice(index, 1);
    updateFileList();
    analyzeData();
}

// データ解析関数
function analyzeData() {
    if (uploadedFiles.length === 0) {
        analysisSection.style.display = 'none';
        return;
    }

    // データをリセット
    analysisData = {
        totalHours: 0,
        avgHours: 0,
        timeData: [],
        issues: {},
        insights: {}
    };

    // 各ファイルを解析
    uploadedFiles.forEach((file, fileIndex) => {
        const content = file.content;
        parseTimeData(content, file.name, fileIndex);
        parseIssues(content);
        parseInsights(content);
    });

    // 平均を計算
    if (uploadedFiles.length > 0) {
        analysisData.avgHours = analysisData.totalHours / uploadedFiles.length;
    }

    // UIを更新
    updateUI();
}

function parseTimeData(content, fileName, fileIndex) {
    // 合計作業時間の抽出
    const totalMatch = content.match(/合計作業時間[：:]\s*(\d+\.?\d*)\s*時間/);
    if (totalMatch) {
        const hours = parseFloat(totalMatch[1]);
        analysisData.totalHours += hours;
        analysisData.timeData.push({
            fileName: fileName,
            hours: hours,
            index: fileIndex
        });
    }

    // 平均1日あたりの抽出（参考用、最初のファイルから取得）
    if (fileIndex === 0) {
        const avgMatch = content.match(/平均1日あたり[：:]\s*約?(\d+\.?\d*)\s*時間/);
        if (avgMatch) {
            analysisData.avgHours = parseFloat(avgMatch[1]);
        }
    }
}

function parseIssues(content) {
    // 課題・問題点セクションを抽出
    const issuesMatch = content.match(/##\s*課題・問題点\s*\n\n([\s\S]*?)(?=\n##|$)/);
    if (!issuesMatch) return;

    const issuesSection = issuesMatch[1];
    
    // カテゴリごとに分割
    const categoryMatches = issuesSection.matchAll(/###\s*(.+?)\s*\n\n([\s\S]*?)(?=\n###|$)/g);
    
    for (const match of categoryMatches) {
        const category = match[1].trim();
        const items = match[2];
        
        if (!analysisData.issues[category]) {
            analysisData.issues[category] = [];
        }
        
        // リストアイテムを抽出（⚠️マーカー付き）
        const itemMatches = items.matchAll(/[-*]\s*⚠️\s*(.+?)(?=\n[-*]|\n\n|$)/g);
        for (const itemMatch of itemMatches) {
            const item = itemMatch[1].trim();
            if (item && !analysisData.issues[category].includes(item)) {
                analysisData.issues[category].push(item);
            }
        }
    }
}

function parseInsights(content) {
    // 学び・気づきセクションを抽出
    const insightsMatch = content.match(/##\s*学び・気づき\s*\n\n([\s\S]*?)(?=\n##|$)/);
    if (!insightsMatch) return;

    const insightsSection = insightsMatch[1];
    
    // カテゴリごとに分割
    const categoryMatches = insightsSection.matchAll(/###\s*(.+?)\s*\n\n([\s\S]*?)(?=\n###|$)/g);
    
    for (const match of categoryMatches) {
        const category = match[1].trim();
        const items = match[2];
        
        if (!analysisData.insights[category]) {
            analysisData.insights[category] = [];
        }
        
        // リストアイテムを抽出（💡マーカー付き）
        const itemMatches = items.matchAll(/[-*]\s*💡\s*(.+?)(?=\n[-*]|\n\n|$)/g);
        for (const itemMatch of itemMatches) {
            const item = itemMatch[1].trim();
            if (item && !analysisData.insights[category].includes(item)) {
                analysisData.insights[category].push(item);
            }
            }
    }
}

// UI更新関数
function updateUI() {
    // 統計情報を更新
    totalHoursEl.textContent = analysisData.totalHours.toFixed(1) + '時間';
    avgHoursEl.textContent = analysisData.avgHours.toFixed(1) + '時間';
    fileCountEl.textContent = uploadedFiles.length + '件';

    // グラフを更新
    updateChart();

    // 課題・問題点を表示
    displayIssues();

    // 学び・気づきを表示
    displayInsights();

    // 分析セクションを表示
    analysisSection.style.display = 'block';
}

function updateChart() {
    const ctx = document.getElementById('timeChart').getContext('2d');
    
    // 既存のチャートを破棄
    if (timeChart) {
        timeChart.destroy();
    }

    const labels = analysisData.timeData.map((data, index) => 
        `週報${index + 1}`
    );
    const hours = analysisData.timeData.map(data => data.hours);

    timeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: '作業時間（時間）',
                data: hours,
                backgroundColor: 'rgba(102, 126, 234, 0.6)',
                borderColor: 'rgba(102, 126, 234, 1)',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.parsed.y.toFixed(1) + '時間';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value + '時間';
                        }
                    }
                }
            }
        }
    });
}

function displayIssues() {
    issuesContent.innerHTML = '';
    
    const categories = Object.keys(analysisData.issues);
    
    if (categories.length === 0) {
        issuesContent.innerHTML = '<p class="empty-message">課題・問題点が見つかりませんでした</p>';
        return;
    }

    categories.forEach(category => {
        const categorySection = document.createElement('div');
        categorySection.className = 'category-section';
        
        const categoryTitle = document.createElement('div');
        categoryTitle.className = 'category-title';
        categoryTitle.textContent = category;
        categorySection.appendChild(categoryTitle);
        
        const itemList = document.createElement('ul');
        itemList.className = 'item-list';
        
        analysisData.issues[category].forEach(item => {
            const li = document.createElement('li');
            li.className = 'issue-item';
            li.textContent = item;
            itemList.appendChild(li);
        });
        
        categorySection.appendChild(itemList);
        issuesContent.appendChild(categorySection);
    });
}

function displayInsights() {
    insightsContent.innerHTML = '';
    
    const categories = Object.keys(analysisData.insights);
    
    if (categories.length === 0) {
        insightsContent.innerHTML = '<p class="empty-message">学び・気づきが見つかりませんでした</p>';
        return;
    }

    categories.forEach(category => {
        const categorySection = document.createElement('div');
        categorySection.className = 'category-section';
        
        const categoryTitle = document.createElement('div');
        categoryTitle.className = 'category-title';
        categoryTitle.textContent = category;
        categorySection.appendChild(categoryTitle);
        
        const itemList = document.createElement('ul');
        itemList.className = 'item-list';
        
        analysisData.insights[category].forEach(item => {
            const li = document.createElement('li');
            li.className = 'insight-item';
            li.textContent = item;
            itemList.appendChild(li);
        });
        
        categorySection.appendChild(itemList);
        insightsContent.appendChild(categorySection);
    });
}

