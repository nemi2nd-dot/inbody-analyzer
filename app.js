// InBody Analyzer Application Logic

// アプリケーションの状態管理
let appState = {
  records: [], // 測定レコードのリスト (日付の降順で保持)
  selectedMetric: 'weight', // 現在選択されている指標
  selectedPeriod: 'all', // 選択されている期間 ('all', '30', '90')
  showActual: true, // 実測値の表示状態
  showMA: true, // 移動平均線の表示状態
  gender: 'male', // 性別 ('male' or 'female')
  goals: { // 目標値
    weight: null,
    skeletalMuscleMass: null,
    bodyFatPercent: null,
    inBodyScore: null
  },
  visibleMetrics: ['weight', 'bodyFatPercent', 'bmi', 'basalMetabolicRate', 'skeletalMuscleMass', 'muscleMass', 'bodyFatMass', 'inBodyScore', 'dual'], // 表示する指標リスト
  showAllMetrics: false, // その他指標の表示状態トグル
  chartInstance: null, // 折れ線グラフのインスタンス
  balanceChartInstance: null // レーダーチャートのインスタンス
};

// 指標ごとのメタデータ (ラベル、単位、カラーテーマなど)
const METRIC_METADATA = {
  weight: { label: '体重', unit: 'kg', color: 'rgb(13, 148, 136)', glow: 'rgba(13, 148, 136, 0.08)', gradientStart: 'rgba(13, 148, 136, 0.15)', gradientEnd: 'rgba(13, 148, 136, 0.0)' },
  skeletalMuscleMass: { label: '骨格筋量', unit: 'kg', color: 'rgb(16, 185, 129)', glow: 'rgba(16, 185, 129, 0.08)', gradientStart: 'rgba(16, 185, 129, 0.15)', gradientEnd: 'rgba(16, 185, 129, 0.0)' },
  bodyFatPercent: { label: '体脂肪率', unit: '%', color: 'rgb(249, 115, 22)', glow: 'rgba(249, 115, 22, 0.08)', gradientStart: 'rgba(249, 115, 22, 0.15)', gradientEnd: 'rgba(249, 115, 22, 0.0)' },
  inBodyScore: { label: 'InBody点数', unit: '点', color: 'rgb(217, 119, 6)', glow: 'rgba(217, 119, 6, 0.08)', gradientStart: 'rgba(217, 119, 6, 0.15)', gradientEnd: 'rgba(217, 119, 6, 0.0)' },
  bmi: { label: 'BMI', unit: '', color: 'rgb(71, 85, 105)', glow: 'rgba(71, 85, 105, 0.08)', gradientStart: 'rgba(71, 85, 105, 0.15)', gradientEnd: 'rgba(71, 85, 105, 0.0)' },
  basalMetabolicRate: { label: '基礎代謝量', unit: 'kcal', color: 'rgb(124, 58, 237)', glow: 'rgba(124, 58, 237, 0.08)', gradientStart: 'rgba(124, 58, 237, 0.15)', gradientEnd: 'rgba(124, 58, 237, 0.0)' },
  muscleMass: { label: '筋肉量', unit: 'kg', color: 'rgb(5, 150, 105)', glow: 'rgba(5, 150, 105, 0.08)', gradientStart: 'rgba(5, 150, 105, 0.15)', gradientEnd: 'rgba(5, 150, 105, 0.0)' },
  bodyFatMass: { label: '体脂肪量', unit: 'kg', color: 'rgb(225, 29, 72)', glow: 'rgba(225, 29, 72, 0.08)', gradientStart: 'rgba(225, 29, 72, 0.15)', gradientEnd: 'rgba(225, 29, 72, 0.0)' }
};

// 起動時にデータを読み込む
// DOMContentLoaded の処理
window.addEventListener('DOMContentLoaded', () => {
  loadData();
  applyProfileSettings();
  setupEventListeners();
  updateUI();
});

// ローカルストレージからロード
function loadData() {
  const saved = localStorage.getItem('inbody_analyzer_records');
  if (saved) {
    try {
      appState.records = JSON.parse(saved);
      // 日付の降順でソートを確実に維持
      appState.records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } catch (e) {
      console.error('Failed to parse saved records', e);
      appState.records = [];
    }
  }

  const savedGender = localStorage.getItem('inbody_analyzer_gender');
  if (savedGender === 'male' || savedGender === 'female') {
    appState.gender = savedGender;
  }

  const savedGoals = localStorage.getItem('inbody_analyzer_goals');
  if (savedGoals) {
    try {
      appState.goals = JSON.parse(savedGoals);
    } catch (e) {
      console.error('Failed to parse saved goals', e);
    }
  }

  const savedVisible = localStorage.getItem('inbody_analyzer_visible_metrics');
  if (savedVisible) {
    try {
      appState.visibleMetrics = JSON.parse(savedVisible);
    } catch (e) {
      console.error('Failed to parse saved visible metrics', e);
      appState.visibleMetrics = ['weight', 'bodyFatPercent', 'bmi', 'basalMetabolicRate', 'skeletalMuscleMass', 'muscleMass', 'bodyFatMass', 'inBodyScore', 'dual'];
    }
  } else {
    appState.visibleMetrics = ['weight', 'bodyFatPercent', 'bmi', 'basalMetabolicRate', 'skeletalMuscleMass', 'muscleMass', 'bodyFatMass', 'inBodyScore', 'dual'];
  }

  const savedShowAll = localStorage.getItem('inbody_analyzer_show_all_metrics');
  if (savedShowAll !== null) {
    appState.showAllMetrics = savedShowAll === 'true';
  } else {
    appState.showAllMetrics = false;
  }
}

// ローカルストレージへ保存
function saveData() {
  localStorage.setItem('inbody_analyzer_records', JSON.stringify(appState.records));
  localStorage.setItem('inbody_analyzer_gender', appState.gender);
  localStorage.setItem('inbody_analyzer_goals', JSON.stringify(appState.goals));
  localStorage.setItem('inbody_analyzer_visible_metrics', JSON.stringify(appState.visibleMetrics));
  localStorage.setItem('inbody_analyzer_show_all_metrics', appState.showAllMetrics.toString());
}

// プロファイル設定のDOM反映
function applyProfileSettings() {
  const maleBtn = document.getElementById('gender-male');
  const femaleBtn = document.getElementById('gender-female');
  if (maleBtn && femaleBtn) {
    maleBtn.classList.remove('active');
    femaleBtn.classList.remove('active');
    if (appState.gender === 'male') {
      maleBtn.classList.add('active');
    } else {
      femaleBtn.classList.add('active');
    }
  }

  const setGoalInput = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== null && val !== undefined ? val : '';
  };
  setGoalInput('goal-weight', appState.goals.weight);
  setGoalInput('goal-skeletal', appState.goals.skeletalMuscleMass);
  setGoalInput('goal-fat-percent', appState.goals.bodyFatPercent);
  setGoalInput('goal-score', appState.goals.inBodyScore);

  // 表示する指標チェックボックスの状態を復元
  const metrics = ['weight', 'bodyFatPercent', 'bmi', 'basalMetabolicRate', 'skeletalMuscleMass', 'muscleMass', 'bodyFatMass', 'inBodyScore', 'dual'];
  metrics.forEach(m => {
    const chk = document.querySelector(`.checkbox-container input[data-metric="${m}"]`);
    if (chk) {
      chk.checked = appState.visibleMetrics.includes(m);
    }
  });
}



// イベントリスナー設定
function setupEventListeners() {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('csv-file-input');
  const clearBtn = document.getElementById('clear-all-btn');
  const periodBtns = document.querySelectorAll('.period-btn');
  const metricChips = document.querySelectorAll('.metric-chip');
  const maToggle = document.getElementById('ma-toggle');

  // ドラッグ＆ドロップ対応
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleCSVFile(files[0]);
    }
  });

  // クリックでファイル選択
  dropZone.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      handleCSVFile(files[0]);
      fileInput.value = ''; // 同じファイルを再選択できるようにリセット
    }
  });

  // 全消去
  clearBtn.addEventListener('click', () => {
    if (confirm('すべての測定データを消去しますか？この操作は取り消せません。')) {
      appState.records = [];
      saveData();
      updateUI();
    }
  });

  // 期間切り替え
  periodBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      periodBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      appState.selectedPeriod = btn.dataset.period;
      updateChart();
    });
  });

  // 指標切り替え
  metricChips.forEach(chip => {
    chip.addEventListener('click', () => {
      metricChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      appState.selectedMetric = chip.dataset.metric;
      updateChart();
    });
  });

  const actualToggle = document.getElementById('actual-toggle');

  // 実測値トグルの切り替え
  actualToggle.addEventListener('change', (e) => {
    if (!e.target.checked && !appState.showMA) {
      e.target.checked = true;
      alert('実測値または移動平均のいずれか一方は表示する必要があります。');
      return;
    }
    appState.showActual = e.target.checked;
    updateChart();
  });

  // 移動平均トグルの切り替え
  maToggle.addEventListener('change', (e) => {
    if (!e.target.checked && !appState.showActual) {
      e.target.checked = true;
      alert('実測値または移動平均のいずれか一方は表示する必要があります。');
      return;
    }
    appState.showMA = e.target.checked;
    updateChart();
  });



  // 設定アコーディオンの開閉
  const toggleSettingsBtn = document.getElementById('toggle-settings-btn');
  const settingsContent = document.getElementById('settings-content');
  const settingsAccordion = document.querySelector('.settings-accordion');
  if (toggleSettingsBtn && settingsContent && settingsAccordion) {
    toggleSettingsBtn.addEventListener('click', () => {
      const isHidden = settingsContent.classList.contains('hidden');
      if (isHidden) {
        settingsContent.classList.remove('hidden');
        settingsAccordion.classList.add('open');
      } else {
        settingsContent.classList.add('hidden');
        settingsAccordion.classList.remove('open');
      }
    });
  }

  // 性別切り替え
  const maleBtn = document.getElementById('gender-male');
  const femaleBtn = document.getElementById('gender-female');
  if (maleBtn && femaleBtn) {
    maleBtn.addEventListener('click', () => {
      maleBtn.classList.add('active');
      femaleBtn.classList.remove('active');
      appState.gender = 'male';
    });
    femaleBtn.addEventListener('click', () => {
      femaleBtn.classList.add('active');
      maleBtn.classList.remove('active');
      appState.gender = 'female';
    });
  }

  // 設定保存
  const saveSettingsBtn = document.getElementById('save-settings-btn');
  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', () => {
      const getFloatVal = (id) => {
        const val = parseFloat(document.getElementById(id).value);
        return isNaN(val) ? null : val;
      };
      
      // 表示指標チェックボックスの回収
      const nextVisible = [];
      const chks = document.querySelectorAll('.visible-metrics-grid input[type="checkbox"]');
      chks.forEach(chk => {
        if (chk.checked) {
          nextVisible.push(chk.dataset.metric);
        }
      });

      if (nextVisible.length === 0) {
        alert('少なくとも1つの指標を表示するようにチェックを入れてください。');
        return;
      }

      appState.goals.weight = getFloatVal('goal-weight');
      appState.goals.skeletalMuscleMass = getFloatVal('goal-skeletal');
      appState.goals.bodyFatPercent = getFloatVal('goal-fat-percent');
      appState.goals.inBodyScore = getFloatVal('goal-score');
      appState.visibleMetrics = nextVisible;
      
      saveData();
      updateUI(); // グラフや目標ラインなどを即座に再描画
      alert('設定を保存しました。');
      
      // アコーディオンを閉じる
      if (settingsContent && settingsAccordion) {
        settingsContent.classList.add('hidden');
        settingsAccordion.classList.remove('open');
      }
    });
  }

  // その他項目の表示切り替え
  const toggleMetricsBtn = document.getElementById('toggle-metrics-btn');
  if (toggleMetricsBtn) {
    toggleMetricsBtn.addEventListener('click', () => {
      appState.showAllMetrics = !appState.showAllMetrics;
      saveData();
      updateUI();
    });
  }
}

// ファイル読み込み処理
function handleCSVFile(file) {
  if (!file.name.endsWith('.csv')) {
    alert('CSVファイルのみ対応しています。');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const text = e.target.result;
    const parsed = parseInBodyCSV(text);
    if (parsed.length > 0) {
      mergeAndSaveRecords(parsed);
    } else {
      alert('有効なInBodyのCSVデータが見つかりませんでした。ヘッダーおよびデータ形式を確認してください。');
    }
  };
  reader.readAsText(file, 'UTF-8');
}

// InBody CSVパース処理
function parseInBodyCSV(csvText) {
  // 改行コードで分割
  const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) return [];

  // ヘッダー列を解析
  const headers = lines[0].split(',').map(h => h.trim());
  const dateIdx = headers.indexOf('日付');
  const weightIdx = headers.indexOf('体重(kg)');
  const skeletalIdx = headers.indexOf('骨格筋量(kg)');
  const muscleIdx = headers.indexOf('筋肉量(kg)');
  const fatMassIdx = headers.indexOf('体脂肪量(kg)');
  const bmiIdx = headers.indexOf('BMI(kg/m²)');
  const fatPercentIdx = headers.indexOf('体脂肪率(%)');
  const bmrIdx = headers.indexOf('基礎代謝量(kcal)');
  const scoreIdx = headers.indexOf('InBody点数');
  const whrIdx = headers.indexOf('ウエストヒップ比');
  const visceralIdx = headers.indexOf('内臓脂肪レベル(Level)');
  const bodyWaterIdx = headers.indexOf('体水分量(L)');
  const intraWaterIdx = headers.indexOf('細胞内水分量(L)');
  const extraWaterIdx = headers.indexOf('細胞外水分量(L)');

  // 四肢筋肉量 (NEW)
  const rightArmIdx = headers.indexOf('右腕筋肉量(kg)');
  const leftArmIdx = headers.indexOf('左腕筋肉量(kg)');
  const trunkIdx = headers.indexOf('体幹筋肉量(kg)');
  const rightLegIdx = headers.indexOf('右脚筋肉量(kg)');
  const leftLegIdx = headers.indexOf('左脚筋肉量(kg)');

  if (dateIdx === -1 || weightIdx === -1) {
    return []; // 必須項目が無い場合はエラー
  }

  const parsedRecords = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim());
    if (cols.length < headers.length) continue;

    const rawDate = cols[dateIdx];
    if (!rawDate || rawDate.length < 8) continue;

    // YYYYMMDDhhmmss 形式をパース
    let dateISO = '';
    try {
      const year = parseInt(rawDate.substring(0, 4));
      const month = parseInt(rawDate.substring(4, 6)) - 1;
      const day = parseInt(rawDate.substring(6, 8));
      const hour = rawDate.length >= 10 ? parseInt(rawDate.substring(8, 10)) : 12;
      const minute = rawDate.length >= 12 ? parseInt(rawDate.substring(10, 12)) : 0;
      const second = rawDate.length >= 14 ? parseInt(rawDate.substring(12, 14)) : 0;

      const d = new Date(year, month, day, hour, minute, second);
      if (isNaN(d.getTime())) continue;
      dateISO = d.toISOString();
    } catch (e) {
      continue;
    }

    const valOr = (idx, def = 0) => {
      if (idx === -1 || !cols[idx]) return def;
      const val = parseFloat(cols[idx]);
      return isNaN(val) ? def : val;
    };

    const valOrOpt = (idx) => {
      if (idx === -1 || !cols[idx] || cols[idx] === '-') return null;
      const val = parseFloat(cols[idx]);
      return isNaN(val) ? null : val;
    };

    parsedRecords.push({
      date: dateISO,
      weight: valOr(weightIdx),
      skeletalMuscleMass: valOr(skeletalIdx),
      muscleMass: valOr(muscleIdx),
      bodyFatMass: valOr(fatMassIdx),
      bmi: valOr(bmiIdx),
      bodyFatPercent: valOr(fatPercentIdx),
      basalMetabolicRate: valOr(bmrIdx),
      inBodyScore: valOr(scoreIdx),
      waistHipRatio: valOrOpt(whrIdx),
      visceralFatLevel: valOrOpt(visceralIdx),
      bodyWater: valOrOpt(bodyWaterIdx),
      intracellularWater: valOrOpt(intraWaterIdx),
      extracellularWater: valOrOpt(extraWaterIdx),
      // 四肢別筋肉量 (NEW)
      rightArmMuscle: valOrOpt(rightArmIdx),
      leftArmMuscle: valOrOpt(leftArmIdx),
      trunkMuscle: valOrOpt(trunkIdx),
      rightLegMuscle: valOrOpt(rightLegIdx),
      leftLegMuscle: valOrOpt(leftLegIdx)
    });
  }

  return parsedRecords;
}

// 既存データとマージして保存
function mergeAndSaveRecords(newRecords) {
  const recordMap = new Map();
  
  // 既存のデータを日付（YYYY-MM-DD）キーでマップに追加
  appState.records.forEach(r => {
    const key = r.date.split('T')[0];
    recordMap.set(key, r);
  });

  // 新しいデータを日付キーでマップに追加（同じ日のデータは新しいもので上書きマージ）
  let importCount = 0;
  newRecords.forEach(r => {
    const key = r.date.split('T')[0];
    if (!recordMap.has(key)) {
      importCount++;
    }
    recordMap.set(key, r);
  });

  // マップから配列に戻し、日付の降順（最新が先頭）でソート
  appState.records = Array.from(recordMap.values()).sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  saveData();
  updateUI();

  // インポート結果バッジの表示
  const summaryDiv = document.getElementById('import-summary');
  const countText = document.getElementById('import-count-text');
  countText.innerText = `${importCount}件の新規データを追加しました（合計 ${appState.records.length}件）`;
  summaryDiv.classList.remove('hidden');

  setTimeout(() => {
    summaryDiv.classList.add('hidden');
  }, 6000);
}

// UI更新処理
function updateUI() {
  updateVisibleChips();
  updateMetricsDashboard();
  updateChart();
  updateAnalysisFeedback();
  updateBalanceChart();
  updateSMICard();
  
  // 全消去ボタンの活性化状態制御
  const hasData = appState.records.length > 0;
  document.getElementById('clear-all-btn').disabled = !hasData;
}

// 優先指標とその他指標の定義
const PRIORITY_METRICS = ['weight', 'bodyFatPercent', 'bmi', 'basalMetabolicRate'];
const OTHER_METRICS = ['skeletalMuscleMass', 'muscleMass', 'bodyFatMass', 'inBodyScore', 'dual'];

// 指標チップの表示・非表示をDOMに反映する処理
function updateVisibleChips() {
  const chips = document.querySelectorAll('.metric-chip');
  
  // 各チップの表示・非表示を切り替え
  chips.forEach(chip => {
    const m = chip.dataset.metric;
    if (!m) return; // トグルボタンはdata-metricを持たないのでスキップ

    const isPriority = PRIORITY_METRICS.includes(m);
    const isConfiguredVisible = appState.visibleMetrics.includes(m);

    if (isPriority) {
      // 優先指標は設定でチェックされていれば常時表示
      if (isConfiguredVisible) {
        chip.classList.remove('hidden');
      } else {
        chip.classList.add('hidden');
      }
    } else {
      // その他指標は、設定でチェックされており、かつトグルがONの時のみ表示
      if (isConfiguredVisible && appState.showAllMetrics) {
        chip.classList.remove('hidden');
      } else {
        chip.classList.add('hidden');
      }
    }
  });

  // トグルボタン自体の表示・テキストを制御
  const toggleBtn = document.getElementById('toggle-metrics-btn');
  const toggleText = document.getElementById('toggle-metrics-text');
  
  // 設定でその他指標が少なくとも1つ有効になっているか確認
  const anyOtherConfigured = OTHER_METRICS.some(m => appState.visibleMetrics.includes(m));
  
  if (toggleBtn && toggleText) {
    if (anyOtherConfigured) {
      toggleBtn.classList.remove('hidden');
      if (appState.showAllMetrics) {
        toggleText.innerHTML = '非表示 ▲';
      } else {
        toggleText.innerHTML = '表示する ▼';
      }
    } else {
      toggleBtn.classList.add('hidden');
    }
  }

  // アクティブな指標が表示対象から外れてしまった場合、表示されている最初の指標にフォールバック
  const currentMetricVisible = PRIORITY_METRICS.includes(appState.selectedMetric) 
    ? appState.visibleMetrics.includes(appState.selectedMetric)
    : (appState.visibleMetrics.includes(appState.selectedMetric) && appState.showAllMetrics);

  if (!currentMetricVisible) {
    // 表示されている最初の指標を探す
    let fallback = 'weight';
    const firstVisiblePriority = PRIORITY_METRICS.find(m => appState.visibleMetrics.includes(m));
    if (firstVisiblePriority) {
      fallback = firstVisiblePriority;
    } else if (appState.showAllMetrics) {
      const firstVisibleOther = OTHER_METRICS.find(m => appState.visibleMetrics.includes(m));
      if (firstVisibleOther) {
        fallback = firstVisibleOther;
      }
    }
    
    appState.selectedMetric = fallback;
    
    // チップのアクティブ状態のクラスを切り替え
    chips.forEach(chip => {
      chip.classList.remove('active');
      if (chip.dataset.metric === fallback) {
        chip.classList.add('active');
      }
    });
  }
}

// 各種指標カード（最新値）の更新
function updateMetricsDashboard() {
  const latest = appState.records[0] || null;

  const updateField = (id, value, suffix = '') => {
    const element = document.getElementById(id);
    if (!element) return;
    if (latest && value !== null && value !== undefined && value !== 0) {
      element.innerHTML = `${value.toFixed(1)}${suffix}`;
    } else {
      element.innerHTML = `--.-${suffix}`;
    }
  };

  if (latest) {
    updateField('latest-weight', latest.weight, ' <small>kg</small>');
    updateField('latest-skeletal', latest.skeletalMuscleMass, ' <small>kg</small>');
    updateField('latest-fat-percent', latest.bodyFatPercent, ' <small>%</small>');
    updateField('latest-bmi', latest.bmi, '');
    updateField('latest-muscle', latest.muscleMass, ' <small>kg</small>');
    updateField('latest-fat-mass', latest.bodyFatMass, ' <small>kg</small>');
    
    // 整数で表示したいもの
    const scoreEl = document.getElementById('latest-score');
    if (scoreEl && latest.inBodyScore) {
      scoreEl.innerHTML = `${Math.round(latest.inBodyScore)} <small>点</small>`;
    } else if (scoreEl) {
      scoreEl.innerHTML = `-- <small>点</small>`;
    }

    const bmrEl = document.getElementById('latest-bmr');
    if (bmrEl && latest.basalMetabolicRate) {
      bmrEl.innerHTML = `${Math.round(latest.basalMetabolicRate)} <small>kcal</small>`;
    } else if (bmrEl) {
      bmrEl.innerHTML = `---- <small>kcal</small>`;
    }
  } else {
    // データがない場合は初期化
    document.getElementById('latest-weight').innerHTML = '--.- <small>kg</small>';
    document.getElementById('latest-skeletal').innerHTML = '--.- <small>kg</small>';
    document.getElementById('latest-fat-percent').innerHTML = '--.- <small>%</small>';
    document.getElementById('latest-score').innerHTML = '-- <small>点</small>';
    document.getElementById('latest-bmi').innerHTML = '--.-';
    document.getElementById('latest-bmr').innerHTML = '---- <small>kcal</small>';
    document.getElementById('latest-muscle').innerHTML = '--.- <small>kg</small>';
    document.getElementById('latest-fat-mass').innerHTML = '--.- <small>kg</small>';
  }
}

// 移動平均の計算 (直近5データの平均)
function calculateMovingAverage(data, period = 5) {
  const result = [];
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - period + 1);
    const subset = data.slice(start, i + 1);
    const sum = subset.reduce((acc, val) => acc + val, 0);
    result.push(sum / subset.length);
  }
  return result;
}

// グラフ描画・更新処理
function updateChart() {
  const canvas = document.getElementById('trends-chart');
  const overlay = document.getElementById('no-data-overlay');
  
  if (appState.records.length < 2) {
    overlay.classList.remove('hidden');
    if (appState.chartInstance) {
      appState.chartInstance.destroy();
      appState.chartInstance = null;
    }
    return;
  }
  
  overlay.classList.add('hidden');

  // 表示期間に基づいてデータをフィルタリング
  let filtered = [...appState.records].reverse(); // グラフ描画用に日付昇順にする
  
  if (appState.selectedPeriod !== 'all') {
    const latestDate = new Date(appState.records[0].date);
    const filterDays = parseInt(appState.selectedPeriod);
    const cutoffTime = latestDate.getTime() - filterDays * 24 * 60 * 60 * 1000;
    
    filtered = filtered.filter(r => new Date(r.date).getTime() >= cutoffTime);
  }

  // 表示データ配列の抽出
  const labels = filtered.map(r => {
    const d = new Date(r.date);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  });

  const metric = appState.selectedMetric;
  const isDual = metric === 'dual';

  let values = [];
  let maValues = [];
  let meta = null;

  if (isDual) {
    meta = {
      label: '2軸同時表示',
      unit: '',
      color: 'rgb(168, 85, 247)',
      gradientStart: 'rgba(168, 85, 247, 0.1)',
      gradientEnd: 'rgba(168, 85, 247, 0.0)'
    };
  } else {
    values = filtered.map(r => r[metric] || 0);
    maValues = calculateMovingAverage(values, 5);
    meta = METRIC_METADATA[metric];
  }

  // 既存のグラフがあれば破棄
  if (appState.chartInstance) {
    appState.chartInstance.destroy();
  }

  const ctx = canvas.getContext('2d');
  
  // プレミアムなグラデーションの作成
  const gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, meta.gradientStart);
  gradient.addColorStop(1, meta.gradientEnd);

  // データセット配列の作成
  const datasets = [];

  if (isDual) {
    const muscleMeta = METRIC_METADATA['skeletalMuscleMass'];
    const fatMeta = METRIC_METADATA['bodyFatPercent'];
    
    const muscleVals = filtered.map(r => r.skeletalMuscleMass || 0);
    const fatVals = filtered.map(r => r.bodyFatPercent || 0);

    if (appState.showActual) {
      // 骨格筋量 (左Y軸)
      datasets.push({
        label: `${muscleMeta.label}`,
        data: muscleVals,
        borderColor: muscleMeta.color,
        borderWidth: 3,
        yAxisID: 'y',
        fill: false,
        tension: 0.3,
        pointBackgroundColor: muscleMeta.color,
        pointBorderColor: 'rgba(255, 255, 255, 0.8)',
        pointBorderWidth: 1.5,
        pointRadius: 4,
        pointHoverRadius: 6
      });
      // 体脂肪率 (右Y軸)
      datasets.push({
        label: `${fatMeta.label}`,
        data: fatVals,
        borderColor: fatMeta.color,
        borderWidth: 3,
        yAxisID: 'y1',
        fill: false,
        tension: 0.3,
        pointBackgroundColor: fatMeta.color,
        pointBorderColor: 'rgba(255, 255, 255, 0.8)',
        pointBorderWidth: 1.5,
        pointRadius: 4,
        pointHoverRadius: 6
      });
    }

    if (appState.showMA) {
      const muscleMAs = calculateMovingAverage(muscleVals, 5);
      const fatMAs = calculateMovingAverage(fatVals, 5);
      
      datasets.push({
        label: `${muscleMeta.label} (5点移動平均)`,
        data: muscleMAs,
        borderColor: 'rgba(52, 211, 153, 0.75)',
        borderWidth: 1.8,
        borderDash: [5, 5],
        yAxisID: 'y',
        fill: false,
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 3
      });
      datasets.push({
        label: `${fatMeta.label} (5点移動平均)`,
        data: fatMAs,
        borderColor: 'rgba(236, 72, 153, 0.75)',
        borderWidth: 1.8,
        borderDash: [5, 5],
        yAxisID: 'y1',
        fill: false,
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 3
      });
    }

    // 2軸時の目標線
    if (appState.goals.skeletalMuscleMass) {
      datasets.push({
        label: '目標骨格筋量',
        data: Array(filtered.length).fill(appState.goals.skeletalMuscleMass),
        borderColor: 'rgba(52, 211, 153, 0.45)',
        borderWidth: 1.5,
        borderDash: [3, 3],
        yAxisID: 'y',
        fill: false,
        pointRadius: 0,
        pointHoverRadius: 0
      });
    }
    if (appState.goals.bodyFatPercent) {
      datasets.push({
        label: '目標体脂肪率',
        data: Array(filtered.length).fill(appState.goals.bodyFatPercent),
        borderColor: 'rgba(236, 72, 153, 0.45)',
        borderWidth: 1.5,
        borderDash: [3, 3],
        yAxisID: 'y1',
        fill: false,
        pointRadius: 0,
        pointHoverRadius: 0
      });
    }

  } else {
    // 1軸通常描画
    if (appState.showActual) {
      datasets.push({
        label: `${meta.label} (${meta.unit})`,
        data: values,
        borderColor: meta.color,
        borderWidth: 3,
        backgroundColor: gradient,
        fill: true,
        tension: 0.3,
        pointBackgroundColor: meta.color,
        pointBorderColor: 'rgba(255, 255, 255, 0.8)',
        pointBorderWidth: 1.5,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointHoverBorderWidth: 2,
        shadowColor: meta.color,
        shadowBlur: 10
      });
    }

    if (appState.showMA) {
      datasets.push({
        label: `5点移動平均`,
        data: maValues,
        borderColor: 'rgba(217, 119, 6, 0.8)', // 落ち着いたアンバー
        borderWidth: 2,
        borderDash: [5, 5],
        fill: false,
        tension: 0.3,
        pointRadius: 0, // 線のみでドットは描画しない
        pointHoverRadius: 4,
        pointBackgroundColor: 'rgba(217, 119, 6, 0.8)'
      });
    }

    // 目標アノテーションラインの追加
    const goalVal = appState.goals[metric];
    if (goalVal !== null && goalVal !== undefined) {
      datasets.push({
        label: `目標 ${meta.label}`,
        data: Array(filtered.length).fill(goalVal),
        borderColor: 'rgba(239, 68, 68, 0.45)', // 柔らかい警告レッド
        borderWidth: 1.5,
        borderDash: [4, 4],
        fill: false,
        pointRadius: 0,
        pointHoverRadius: 0
      });
    }
  }

  // クリーンなライトテーマに合わせたカラー調整
  const gridColorX = 'rgba(0, 0, 0, 0.03)';
  const gridColorY = 'rgba(0, 0, 0, 0.04)';
  const tickBorderColor = 'rgba(0, 0, 0, 0.06)';
  const labelColor = '#64748b';
  const tooltipBg = '#ffffff';
  const tooltipBorder = 'rgba(0, 0, 0, 0.08)';
  const tooltipTitle = '#0f172a';
  const tooltipBody = '#475569';

  // Y軸の定義
  const scales = {
    x: {
      grid: {
        color: gridColorX,
        tickColor: tickBorderColor
      },
      ticks: {
        color: labelColor,
        font: { family: 'Plus Jakarta Sans', size: 10 }
      }
    },
    y: {
      grid: {
        color: gridColorY,
        tickColor: tickBorderColor
      },
      ticks: {
        color: labelColor,
        font: { family: 'Plus Jakarta Sans', size: 10 },
        callback: function(value) {
          return value + (isDual ? 'kg' : meta.unit);
        }
      }
    }
  };

  // 2軸表示のときは右側のY軸を追加
  if (isDual) {
    scales.y1 = {
      position: 'right',
      grid: {
        drawOnChartArea: false, // グリッドのダブり回避
        color: gridColorY,
        tickColor: tickBorderColor
      },
      ticks: {
        color: labelColor,
        font: { family: 'Plus Jakarta Sans', size: 10 },
        callback: function(value) {
          return value + '%';
        }
      }
    };
  }

  appState.chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false
      },
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: tooltipBg,
          titleColor: tooltipTitle,
          bodyColor: tooltipBody,
          titleFont: { family: 'Outfit', size: 13, weight: 'bold' },
          bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
          borderColor: tooltipBorder,
          borderWidth: 1,
          padding: 10,
          displayColors: true,
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
          callbacks: {
            label: function(context) {
              const label = context.dataset.label || '';
              const valStr = context.parsed.y.toFixed(1);
              let unit = meta.unit;
              if (isDual) {
                unit = label.includes('体脂肪') ? '%' : 'kg';
              }
              return ` ${label}: ${valStr} ${unit}`;
            }
          }
        }
      },
      scales: scales
    }
  });
}

// 身体組成の変化分析アドバイス
function updateAnalysisFeedback() {
  const card = document.getElementById('analysis-feedback-card');
  const badge = document.getElementById('feedback-phase-badge');
  const text = document.getElementById('feedback-text');

  if (!card || !badge || !text) return;

  if (appState.records.length < 2) {
    card.classList.add('hidden');
    return;
  }

  card.classList.remove('hidden');

  const latest = appState.records[0];
  let past = appState.records[appState.records.length - 1]; // デフォルトは最古

  // 30日前のデータを探す
  const latestTime = new Date(latest.date).getTime();
  const targetTime = latestTime - 30 * 24 * 60 * 60 * 1000;
  let minDiff = Infinity;
  
  appState.records.forEach(r => {
    const diff = Math.abs(new Date(r.date).getTime() - targetTime);
    if (diff < minDiff && new Date(r.date).getTime() < latestTime) {
      minDiff = diff;
      past = r;
    }
  });

  // 増減量の計算
  const diffWeight = latest.weight - past.weight;
  const diffMuscle = latest.skeletalMuscleMass - past.skeletalMuscleMass;
  const diffFat = latest.bodyFatMass - past.bodyFatMass;

  let phase = '維持・安定期';
  let badgeClass = 'phase-badge'; // デフォルトスタイル
  let adviceText = '体重および筋肉量、体脂肪量が安定しています。さらに絞りたい、あるいは筋肉を増やしたい場合は、摂取カロリーの調整やトレーニング強度（総ボリューム）の変更を検討しましょう。';

  // 分析判定
  if (diffMuscle >= 0.2 && diffFat <= -0.2) {
    phase = '理想的な除脂肪（成功）';
    badgeClass = 'phase-badge normal'; // 緑系
    adviceText = '筋肉量が増え、同時に体脂肪が減っている非常に理想的な状態（ボディリコンポジション）です！タンパク質摂取とトレーニングの強度がしっかりと噛み合っています。この調子で継続しましょう！';
  } else if (diffMuscle >= 0.2 && diffFat >= 0.2) {
    phase = '増量期（バルクアップ）';
    badgeClass = 'phase-badge';
    adviceText = '筋肉が増えていますが、脂肪も同時に蓄積しています。バルクアップ期としては順調ですが、脂肪の増加ペースが早すぎる場合は、少しだけ炭水化物や脂質の摂取量を抑え、クリーンな食事を意識すると良いでしょう。';
  } else if (diffMuscle <= -0.2 && diffFat <= -0.2) {
    phase = 'カタボリック（筋肉減少）';
    badgeClass = 'phase-badge low'; // 赤系
    adviceText = '体重は落ちていますが、大切な筋肉も同時に減少してしまっています。食事制限が過剰であるか、タンパク質不足、あるいは筋トレ強度の低下が原因かもしれません。筋トレの負荷を維持し、タンパク質量を増やしてください。';
  } else if (diffMuscle <= -0.2 && diffFat >= 0.2) {
    phase = '脂肪増加・筋肉減少';
    badgeClass = 'phase-badge low'; // 赤系
    adviceText = '筋肉が減り、脂肪が増えてしまっています。運動不足、または消費カロリーに対して摂取カロリー（特に脂質や糖質）が過剰になっている可能性があります。トレーニングの習慣を見直し、食事のバランスを整えましょう。';
  } else if (Math.abs(diffWeight) <= 0.2 && Math.abs(diffMuscle) <= 0.1 && Math.abs(diffFat) <= 0.1) {
    phase = '停滞期（プラトー）';
    badgeClass = 'phase-badge';
    adviceText = 'ホメオスタシス（恒常性）の働きにより、体が現在の体重に慣れて変化が止まっています。トレーニングの種目や順序を変えて筋肉に新しい刺激を与えるか、一時的に摂取カロリーを少し増減させる（チートデイやハイカーボデイの導入）と、変化のきっかけになります。';
  }

  // 日付のパース
  const pastDateObj = new Date(past.date);
  const dateStr = `${pastDateObj.getMonth() + 1}/${pastDateObj.getDate()}`;

  badge.innerText = phase;
  // クラスのリセットと適用
  badge.className = 'phase-badge';
  badgeClass.split(' ').forEach(cls => badge.classList.add(cls));
  
  text.innerHTML = `
    直近30日前後（${dateStr}の測定）と比較して、体重が <strong>${diffWeight >= 0 ? '+' : ''}${diffWeight.toFixed(1)}kg</strong>、
    骨格筋量が <strong>${diffMuscle >= 0 ? '+' : ''}${diffMuscle.toFixed(1)}kg</strong>、
    体脂肪量が <strong>${diffFat >= 0 ? '+' : ''}${diffFat.toFixed(1)}kg</strong> 変化しています。<br>
    <span style="display: block; margin-top: 0.5rem; color: var(--text-primary); font-weight: 600;">アドバイス: ${adviceText}</span>
  `;
}

// 四肢筋肉バランス（レーダーチャート）の描画
function updateBalanceChart() {
  const canvas = document.getElementById('balance-chart');
  const overlay = document.getElementById('no-radar-overlay');
  
  if (!canvas || !overlay) return;

  const latest = appState.records[0] || null;

  // 四肢筋肉量データが揃っているか確認
  if (!latest || latest.rightArmMuscle === null || latest.leftArmMuscle === null || latest.rightLegMuscle === null || latest.leftLegMuscle === null) {
    overlay.classList.remove('hidden');
    if (appState.balanceChartInstance) {
      appState.balanceChartInstance.destroy();
      appState.balanceChartInstance = null;
    }
    return;
  }

  overlay.classList.add('hidden');

  const dataValues = [
    latest.rightArmMuscle,
    latest.leftArmMuscle,
    latest.leftLegMuscle,
    latest.rightLegMuscle
  ];

  if (appState.balanceChartInstance) {
    appState.balanceChartInstance.destroy();
  }

  const gridColor = 'rgba(0, 0, 0, 0.05)';
  const angleLineColor = 'rgba(0, 0, 0, 0.08)';
  const labelColor = '#475569';

  const ctx = canvas.getContext('2d');
  appState.balanceChartInstance = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['右腕 (kg)', '左腕 (kg)', '左脚 (kg)', '右脚 (kg)'],
      datasets: [{
        label: '四肢筋肉量',
        data: dataValues,
        backgroundColor: 'rgba(13, 148, 136, 0.15)',
        borderColor: 'rgb(13, 148, 136)',
        borderWidth: 2,
        pointBackgroundColor: 'rgb(13, 148, 136)',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgb(13, 148, 136)'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          backgroundColor: '#ffffff',
          borderColor: 'rgba(0, 0, 0, 0.08)',
          borderWidth: 1,
          titleColor: '#0f172a',
          bodyColor: '#475569',
          titleFont: { family: 'Outfit', size: 12, weight: 'bold' },
          bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
          callbacks: {
            label: function(context) {
              return `  ${context.label}: ${context.raw.toFixed(2)} kg`;
            }
          }
        }
      },
      scales: {
        r: {
          grid: {
            color: gridColor
          },
          angleLines: {
            color: angleLineColor
          },
          ticks: {
            display: false, // グリッドの数値を非表示にしてスッキリさせる
            stepSize: 2
          },
          pointLabels: {
            color: labelColor,
            font: {
              family: 'Plus Jakarta Sans',
              size: 11,
              weight: 'bold'
            }
          }
        }
      }
    }
  });
}

// SMI（骨格筋指数）の更新と判定
function updateSMICard() {
  const valueEl = document.getElementById('smi-value');
  const badgeEl = document.getElementById('smi-status-badge');

  if (!valueEl || !badgeEl) return;

  const latest = appState.records[0] || null;

  if (!latest || latest.rightArmMuscle === null || latest.leftArmMuscle === null || latest.rightLegMuscle === null || latest.leftLegMuscle === null || !latest.weight || !latest.bmi) {
    valueEl.innerText = '--.-';
    badgeEl.innerText = '判定待ち';
    badgeEl.className = 'smi-badge';
    return;
  }

  // 四肢筋肉量の合計
  const limbMuscle = latest.rightArmMuscle + latest.leftArmMuscle + latest.rightLegMuscle + latest.leftLegMuscle;
  // 身長の2乗 = 体重 / BMI
  const heightSq = latest.weight / latest.bmi;
  const smi = limbMuscle / heightSq;

  valueEl.innerText = smi.toFixed(2);

  // 性別に応じた判定
  let isNormal = true;
  if (appState.gender === 'male') {
    isNormal = smi >= 7.0;
  } else {
    isNormal = smi >= 5.7;
  }

  if (isNormal) {
    badgeEl.innerText = '正常';
    badgeEl.className = 'smi-badge normal';
  } else {
    badgeEl.innerText = '筋肉量低下';
    badgeEl.className = 'smi-badge low';
  }
}
