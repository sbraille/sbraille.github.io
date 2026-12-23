import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Check,
  Layers,
  ArrowLeft,
  BookOpen,
  SlidersHorizontal,
  Upload,
  Download,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  Info,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  BuiltInLiblouisTableId,
  CustomBrailleRule,
  CustomRuleScope,
  LiblouisTableId,
  LiblouisTableMeta
} from '../types/braille';
import {
  LIBLOUIS_TABLES,
  getAllAvailableTables,
  getTableMetaById,
  translateText,
  asciiToDotsLabel
} from '../utils/liblouisTables';
import {
  createCustomTable,
  deleteCustomTable,
  deleteRuleForTable,
  exportTableAsJson,
  exportTableAsLiblouis,
  getCustomTableById,
  getRulesForTable,
  importBrailleTableFromContent,
  parseUserDotsInputToAscii,
  resetBuiltInTableOverrides,
  upsertRuleForTable
} from '../utils/customTablesStore';
import { getBrailleChart } from '../utils/brailleCharts';
import { asciiToUnicode } from '../utils/brailleCore';
import { screenReader } from '../utils/screenReaderAssistant';

interface TablesWindowProps {
  currentTableId: LiblouisTableId;
  initialView?: 'browse' | 'customise';
  onSelectTable: (tableId: LiblouisTableId) => void;
  onTablesChanged?: () => void;
  onOpenChart?: (tableId: LiblouisTableId) => void;
  onBack: () => void;
}

const DEFAULT_SAMPLES_BY_TABLE: Partial<Record<string, string>> = {
  'ur-pk-g2': 'پاکستان ہمارا پیارا وطن ہے۔ Hello ==السلام عليكم==',
  'ur-pk-g1': 'پاکستان ہمارا پیارا وطن ہے۔ Hello ==السلام عليكم==',
  'ur-g1': 'پاکستان ہمارا پیارا وطن ہے۔',
  'ar-g1': 'السلام عليكم ورحمة الله',
  'ar-g2': 'الحمد لله رب العالمين',
  'fa-g1': 'سلام ایران، زبان فارسی',
  'ps-g1': 'سلام پښتو، ښه راغلاست',
  'sd-g1': 'سلام سنڌي، ڀلي ڪري آيا',
  'he-g1': 'שלום עולם',
  'ru-g1': 'Привет мир',
  'uk-g1': 'Привіт Україно',
  'el-g1': 'Καλημέρα Ελλάδα',
  'tr-g1': 'Merhaba Türkiye güzel gün',
  'pl-g1': 'Dzień dobry Polska',
  'sv-g1': 'God morgon Sverige',
  'no-g1': 'God morgen Norge',
  'da-g1': 'God morgen Danmark',
  'fi-g1': 'Hyvää huomenta Suomi',
  'cs-g1': 'Dobrý den Česko',
  'hu-g1': 'Jó napot Magyarország',
  'ro-g1': 'Bună ziua România',
  'cy-g1': 'Bore da Cymru',
  'ga-g1': 'Dia duit Éire',
  'af-g1': 'Goeie môre Suid-Afrika',
  'sw-g1': 'Habari za asubuhi',
  'hi-g1': 'नमस्ते भारत',
  'pa-g1': 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪੰਜਾਬ',
  'gu-g1': 'નમસ્તે ગુજરાત',
  'mr-g1': 'नमस्कार महाराष्ट्र',
  'ne-g1': 'नमस्ते नेपाल',
  'ta-g1': 'வணக்கம் தமிழ்',
  'te-g1': 'నమస్కారం తెలుగు',
  'kn-g1': 'ನಮಸ್ಕಾರ ಕನ್ನಡ',
  'ml-g1': 'നമസ്കാരം മലയാളം',
  'bn-g1': 'নমস্কার বাংলা',
  'si-g1': 'ආයුබෝවන් ශ්‍රී ලංකා',
  'vi-g1': 'Xin chào Việt Nam',
  'id-g1': 'Selamat pagi Indonesia',
  'ms-g1': 'Selamat pagi Malaysia',
  'ja-kana': 'こんにちは せかい',
  'ko-hangul': '안녕하세요 점자',
  'zh-pinyin': 'nǐ hǎo shì jiè',
  'nemeth-math': '2x + 3 = 15',
  'ueb-math': '2x + 3 = 15',
  'music-braille': 'c d e f g a b',
  'ipa-braille': 'ˈhɛloʊ',
  'eo-g1': 'Saluton ĉiuj eĥoj!',
  'es-g1': '¡Hola España!',
  'es-g2': 'para el corazón',
  'fr-g1': 'Bonjour à tous',
  'fr-g2': 'pour vous être',
  'de-g1': 'Grüße aus Deutschland',
  'de-g2': 'Schule und Haus',
  'de-g3': 'und der ich nicht',
  'it-g1': 'Città più bella',
  'pt-g1': 'São Paulo coração',
  'pt-g2': 'para não mais',
  'nl-g1': 'Goedemorgen wereld',
  'bal-g1': 'سلام بلوچی، وش آتکئے',
  'skr-g1': 'سلام سرائیکی، ٻہوں چنگا',
  'ks-g1': 'آداب کٲشُر، خوش آمدید',
  'ckb-g1': 'سڵاو کوردی سۆرانی',
  'ug-g1': 'ياخشىمۇسىز ئۇيغۇرچە',
  'as-g1': 'নমস্কাৰ অসমীয়া',
  'or-g1': 'ନମସ୍କାର ଓଡ଼ିଆ',
  'sa-g1': 'नमस्ते संस्कृतम् ॐ',
  'th-g1': 'สวัสดี ภาษาไทย',
  'my-g1': 'မင်္ဂလာပါ မြန်မာ',
  'km-g1': 'សួស្តី ភាសាខ្មែរ',
  'lo-g1': 'ສະບາຍດີ ພາສາລາວ',
  'tl-g1': 'Magandang umaga Pilipinas',
  'tl-g2': 'para sa mga tao ang libro',
  'mn-g1': 'Сайн байна уу Монгол',
  'sq-g1': 'Mirëmëngjes Shqipëri',
  'hy-g1': 'Բարև Հայաստան',
  'az-g1': 'Salam Azərbaycan gözəl gün',
  'eu-g1': 'Egun on Euskara',
  'be-g1': 'Прывітанне Беларусь',
  'bg-g1': 'Здравей България',
  'ca-g1': 'Bon dia Catalunya',
  'hr-g1': 'Dobar dan Hrvatska',
  'et-g1': 'Tere hommikust Eesti',
  'ka-g1': 'გამარჯობა საქართველო',
  'is-g1': 'Góðan daginn Ísland',
  'kk-g1': 'Сәлем Қазақстан',
  'lv-g1': 'Labrīt Latvija',
  'lt-g1': 'Labas rytas Lietuva',
  'sr-g1': 'Добар дан Србија',
  'sk-g1': 'Dobrý deň Slovensko',
  'sl-g1': 'Dober dan Slovenija',
  'am-g1': 'ሰላም ኢትዮጵያ።',
  'ha-g1': 'Sannu da zuwa Hausa',
  'zu-g1': 'Sawubona Mzansi',
  'xh-g1': 'Molo Mzantsi Afrika',
  'so-g1': 'Subax wanaagsan Soomaaliya',
  'yo-g1': 'Ẹ káàrọ̀ Yorùbá',
  'la-g1': 'Salvē mundus æternus',
  'marburg-math': '2x + 3 = 15, √9 = 3'
};

const SCOPE_LABELS: Record<CustomRuleScope, string> = {
  always: 'Anywhere / Symbol',
  word: 'Whole Word',
  prefix: 'Word Beginning (Prefix)',
  suffix: 'Word Ending (Suffix)'
};

export const TablesWindow: React.FC<TablesWindowProps> = ({
  currentTableId,
  initialView = 'browse',
  onSelectTable,
  onTablesChanged,
  onOpenChart,
  onBack,
}) => {
  const [activeView, setActiveView] = useState<'browse' | 'customise'>(initialView);
  const [storeVersion, setStoreVersion] = useState<number>(0);

  // Browse tab state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showLiveTester, setShowLiveTester] = useState<boolean>(false);
  const [samplePreviewText, setSamplePreviewText] = useState<string>(
    () => DEFAULT_SAMPLES_BY_TABLE[currentTableId] || 'Hello SBraille 123'
  );
  const [userEditedSample, setUserEditedSample] = useState<boolean>(false);

  // Customise tab state
  const [targetTableId, setTargetTableId] = useState<LiblouisTableId>(currentTableId);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [rulePrint, setRulePrint] = useState<string>('');
  const [ruleDots, setRuleDots] = useState<string>('');
  const [ruleScope, setRuleScope] = useState<CustomRuleScope>('always');
  const [ruleNote, setRuleNote] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create new custom table form
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [newTableName, setNewTableName] = useState<string>('');
  const [newTableLanguage, setNewTableLanguage] = useState<string>('Custom');
  const [newTableGrade, setNewTableGrade] = useState<string>('Custom Grade');
  const [newTableCategory, setNewTableCategory] = useState<LiblouisTableMeta['category']>('english');
  const [newTableBaseId, setNewTableBaseId] = useState<BuiltInLiblouisTableId | 'none'>('en-ueb-g2');
  const [newTableDesc, setNewTableDesc] = useState<string>('');

  // Import base table choice
  const [importBaseTableId, setImportBaseTableId] = useState<BuiltInLiblouisTableId | 'none'>('none');

  // Browse built-in signs to override
  const [signFilter, setSignFilter] = useState<string>('');
  const [confirmAction, setConfirmAction] = useState<'reset-overrides' | 'delete-table' | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const rulePrintInputRef = useRef<HTMLInputElement>(null);
  const importFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActiveView(initialView);
  }, [initialView]);

  useEffect(() => {
    const t = setTimeout(() => headingRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!userEditedSample) {
      setSamplePreviewText(DEFAULT_SAMPLES_BY_TABLE[currentTableId] || 'Hello SBraille 123');
    }
  }, [currentTableId, userEditedSample]);

  const allTables = useMemo(() => {
    void storeVersion;
    return getAllAvailableTables();
  }, [storeVersion]);

  const targetTableMeta = useMemo(() => {
    void storeVersion;
    return getTableMetaById(targetTableId);
  }, [targetTableId, storeVersion]);

  const targetCustomTable = useMemo(() => {
    void storeVersion;
    return getCustomTableById(targetTableId);
  }, [targetTableId, storeVersion]);

  const targetRules = useMemo(() => {
    void storeVersion;
    return getRulesForTable(targetTableId);
  }, [targetTableId, storeVersion]);

  const targetChart = useMemo(() => {
    void storeVersion;
    return getBrailleChart(targetTableId);
  }, [targetTableId, storeVersion]);

  const parsedRuleDots = useMemo(() => {
    if (!ruleDots.trim()) return null;
    return parseUserDotsInputToAscii(ruleDots);
  }, [ruleDots]);

  const categories = [
    { id: 'all', label: 'All (A–Z)' },
    { id: 'custom', label: 'Custom / Edited' },
    { id: 'middle-east', label: 'Urdu & Middle East' },
    { id: 'english', label: 'English' },
    { id: 'european', label: 'European' },
    { id: 'asian', label: 'Asian' },
    { id: 'african', label: 'African' },
    { id: 'technical', label: 'Math & Tech' },
  ];

  const filteredTables = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allTables
      .filter(t => {
        if (selectedCategory === 'custom') {
          if (!t.isCustom && !(t.customRuleCount && t.customRuleCount > 0)) return false;
        } else if (selectedCategory !== 'all' && t.category !== selectedCategory) {
          return false;
        }
        if (!q) return true;
        return (
          t.name.toLowerCase().includes(q) ||
          t.language.toLowerCase().includes(q) ||
          t.grade.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  }, [allTables, searchQuery, selectedCategory]);

  // Alphabetical letter groups for clean A–Z directory layout & quick jump index
  const alphabeticalGroups = useMemo(() => {
    const map = new Map<string, LiblouisTableMeta[]>();
    for (const table of filteredTables) {
      const firstChar = (table.name.trim()[0] || '#').toUpperCase();
      const letter = /[A-Z]/.test(firstChar) ? firstChar : '#';
      const bucket = map.get(letter);
      if (bucket) {
        bucket.push(table);
      } else {
        map.set(letter, [table]);
      }
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredTables]);

  const activePreview = useMemo(() => {
    void storeVersion;
    return translateText(samplePreviewText, currentTableId);
  }, [samplePreviewText, currentTableId, storeVersion]);

  const activeDotsPreview = useMemo(() => {
    const trimmed = activePreview.ascii.slice(0, 24);
    return asciiToDotsLabel(trimmed) + (activePreview.ascii.length > 24 ? ' ...' : '');
  }, [activePreview.ascii]);

  const targetTestPreview = useMemo(() => {
    void storeVersion;
    return translateText(samplePreviewText, targetTableId);
  }, [samplePreviewText, targetTableId, storeVersion]);

  const notifyStoreUpdate = (msg?: string, type: 'success' | 'error' = 'success') => {
    setStoreVersion(v => v + 1);
    onTablesChanged?.();
    if (msg) {
      setStatusMessage({ type, text: msg });
      screenReader.announce(msg, 'assertive');
    }
  };

  const handleChoose = (table: LiblouisTableMeta) => {
    setUserEditedSample(false);
    setSamplePreviewText(DEFAULT_SAMPLES_BY_TABLE[table.id] || 'Hello SBraille 123');
    onSelectTable(table.id);
    screenReader.announce(`Selected ${table.name}`, 'assertive');
  };

  const handleOpenEditForTable = (tableId: LiblouisTableId) => {
    setTargetTableId(tableId);
    setActiveView('customise');
    setConfirmAction(null);
    setStatusMessage(null);
    const meta = getTableMetaById(tableId);
    screenReader.announce(`Opened Braille Table Customiser for ${meta.name}`, 'polite');
  };

  const triggerTextDownload = (content: string, filename: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportLiblouis = (id: LiblouisTableId) => {
    const meta = getTableMetaById(id);
    const rules = getRulesForTable(id);
    const chart = getBrailleChart(id);
    // Include built-in signs from chart when exporting a table so the .ctb file is rich and immediately usable
    const extraEntries: Array<{ print: string; ascii: string; note?: string }> = [];
    for (const sec of chart.sections) {
      if (sec.title.startsWith('Custom & Imported') || sec.title.startsWith('Your Customised')) continue;
      for (const e of sec.entries) {
        if (e.print && e.ascii) {
          extraEntries.push({ print: e.print, ascii: e.ascii, note: e.note });
        }
      }
    }
    const content = exportTableAsLiblouis(meta, rules, extraEntries);
    const safeName = meta.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    triggerTextDownload(content, `${safeName}.ctb`);
    const msg = `Exported ${meta.name} as standard Braille table file ${safeName}.ctb`;
    setStatusMessage({ type: 'success', text: msg });
    screenReader.announce(msg, 'assertive');
  };

  const handleExportJson = (id: LiblouisTableId) => {
    const meta = getTableMetaById(id);
    const rules = getRulesForTable(id);
    const content = exportTableAsJson(meta, rules);
    const safeName = meta.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    triggerTextDownload(content, `${safeName}.sbraille-table.json`, 'application/json;charset=utf-8');
    const msg = `Exported ${meta.name} as SBraille JSON file ${safeName}.sbraille-table.json`;
    setStatusMessage({ type: 'success', text: msg });
    screenReader.announce(msg, 'assertive');
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
      if (!text.trim()) {
        const errText = `File ${file.name} appears to be empty.`;
        setStatusMessage({ type: 'error', text: errText });
        screenReader.announce(errText, 'assertive');
        return;
      }
      const result = importBrailleTableFromContent(text, file.name, importBaseTableId);
      setTargetTableId(result.table.id);
      const formatLabel = result.format === 'json' ? 'SBraille JSON' : 'Standard Braille (.ctb)';
      notifyStoreUpdate(
        `Imported ${formatLabel} table "${result.table.name}" with ${result.importedRuleCount} Braille rules. You can activate or edit it below.`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCreateCustomTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName.trim()) {
      setStatusMessage({ type: 'error', text: 'Please enter a name for your new Braille table.' });
      screenReader.announce('Please enter a name for your new Braille table.', 'assertive');
      return;
    }
    const created = createCustomTable({
      name: newTableName.trim(),
      language: newTableLanguage.trim() || 'Custom',
      grade: newTableGrade.trim() || 'Custom Grade',
      category: newTableCategory,
      description:
        newTableDesc.trim() ||
        (newTableBaseId !== 'none'
          ? `Custom Braille table based on ${newTableBaseId}.`
          : 'Standalone custom Braille table.'),
      baseTableId: newTableBaseId
    });
    setTargetTableId(created.id);
    setShowCreateForm(false);
    setNewTableName('');
    setNewTableDesc('');
    notifyStoreUpdate(`Created new custom Braille table "${created.name}". Add rules below or activate it now.`);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPrint = rulePrint;
    if (!cleanedPrint || cleanedPrint.length === 0) {
      setStatusMessage({ type: 'error', text: 'Enter the print letter, symbol, or word you want to map.' });
      screenReader.announce('Enter print text or character first.', 'assertive');
      return;
    }
    const parsed = parseUserDotsInputToAscii(ruleDots);
    if (parsed.error || !parsed.ascii) {
      const err = parsed.error || 'Enter valid Braille dot numbers (1 to 6) or Braille dots.';
      setStatusMessage({ type: 'error', text: err });
      screenReader.announce(err, 'assertive');
      return;
    }

    upsertRuleForTable(targetTableId, {
      id: editingRuleId || undefined,
      print: cleanedPrint,
      dotsInput: ruleDots.trim(),
      ascii: parsed.ascii,
      scope: ruleScope,
      note: ruleNote.trim() || undefined
    });

    const actionWord = editingRuleId ? 'Updated' : 'Added';
    setEditingRuleId(null);
    setRulePrint('');
    setRuleDots('');
    setRuleNote('');
    setRuleScope('always');
    notifyStoreUpdate(
      `${actionWord} rule "${cleanedPrint}" to ${parsed.dotsLabel} in ${targetTableMeta.name}.`
    );
  };

  const handleEditExistingRule = (rule: CustomBrailleRule) => {
    setEditingRuleId(rule.id);
    setRulePrint(rule.print);
    setRuleDots(rule.dotsInput);
    setRuleScope(rule.scope);
    setRuleNote(rule.note || '');
    setStatusMessage(null);
    setTimeout(() => rulePrintInputRef.current?.focus(), 40);
    screenReader.announce(`Editing rule for ${rule.print}`, 'polite');
  };

  const handleDeleteExistingRule = (rule: CustomBrailleRule) => {
    deleteRuleForTable(targetTableId, rule.id);
    if (editingRuleId === rule.id) {
      setEditingRuleId(null);
      setRulePrint('');
      setRuleDots('');
      setRuleNote('');
    }
    notifyStoreUpdate(`Deleted rule "${rule.print}" from ${targetTableMeta.name}.`);
  };

  const handleLoadBuiltInSignToOverride = (print: string, ascii: string, note: string) => {
    setEditingRuleId(null);
    setRulePrint(print);
    setRuleDots(asciiToUnicode(ascii));
    setRuleScope(print.length > 1 && !/\s/.test(print) ? 'word' : 'always');
    setRuleNote(note);
    setTimeout(() => rulePrintInputRef.current?.focus(), 40);
    screenReader.announce(`Loaded "${print}" into rule editor. Type new dot numbers and press Save Rule.`, 'polite');
  };

  const handleConfirmDestructive = () => {
    if (confirmAction === 'reset-overrides') {
      resetBuiltInTableOverrides(targetTableId);
      setConfirmAction(null);
      notifyStoreUpdate(`Reset all custom overrides on ${targetTableMeta.name} back to defaults.`);
    } else if (confirmAction === 'delete-table' && targetCustomTable) {
      const deletedName = targetCustomTable.name;
      const wasActive = currentTableId === targetTableId;
      deleteCustomTable(targetTableId);
      setConfirmAction(null);
      setTargetTableId('en-ueb-g2');
      if (wasActive) {
        onSelectTable('en-ueb-g2');
      }
      notifyStoreUpdate(`Deleted custom table "${deletedName}".`);
    }
  };

  // Filtered built-in entries from targetChart for quick override picking
  const browsableSignEntries = useMemo(() => {
    const q = signFilter.trim().toLowerCase();
    const list: Array<{ section: string; print: string; ascii: string; unicode: string; dots: string; note: string }> = [];
    for (const sec of targetChart.sections) {
      if (sec.title.startsWith('Custom & Imported') || sec.title.startsWith('Your Customised')) continue;
      for (const entry of sec.entries) {
        if (
          !q ||
          entry.print.toLowerCase().includes(q) ||
          entry.note.toLowerCase().includes(q) ||
          entry.dots.toLowerCase().includes(q)
        ) {
          list.push({
            section: sec.title,
            print: entry.print,
            ascii: entry.ascii,
            unicode: entry.unicode,
            dots: entry.dots,
            note: entry.note
          });
        }
      }
    }
    return list.slice(0, 60);
  }, [targetChart, signFilter]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden max-w-5xl w-full mx-auto px-3 sm:px-6 py-4 gap-3.5">
      {/* Hidden File Input for Importing Braille Tables */}
      <input
        ref={importFileInputRef}
        type="file"
        accept=".ctb,.utb,.cti,.uti,.dis,.txt,.json"
        onChange={handleImportFileChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* Window Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition flex items-center gap-1.5 min-h-[44px]"
            aria-label="Back to previous window"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-lg sm:text-xl font-bold text-white flex items-center gap-2 focus:outline-none"
            >
              <Layers className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>180+ World Languages &amp; {allTables.length} Braille Tables</span>
            </h1>
            <p className="text-xs text-slate-400">
              Choose from 330+ languages and {allTables.length} Braille tables, customise dot rules, or import and export standard (.ctb / .utb) and SBraille JSON tables.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenChart && (
            <button
              type="button"
              onClick={() => onOpenChart(activeView === 'customise' ? targetTableId : currentTableId)}
              className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 hover:text-white text-xs font-bold transition flex items-center gap-1.5 min-h-[44px]"
              aria-label={`Open complete Braille Chart for ${activeView === 'customise' ? targetTableId : currentTableId} inside User Guide`}
            >
              <BookOpen className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>View Braille Chart</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary Two-Tab Mode Switcher: Browse vs Customise/Import/Export */}
      <div
        className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 shrink-0"
        role="tablist"
        aria-label="Braille Table Manager Modes"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'browse'}
          onClick={() => {
            setActiveView('browse');
            screenReader.announce('Browse and Select Tables tab opened', 'polite');
          }}
          className={`flex-1 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 min-h-[44px] ${
            activeView === 'browse'
              ? 'bg-amber-500 text-slate-950 shadow'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Browse &amp; Select Tables</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeView === 'customise'}
          onClick={() => {
            setActiveView('customise');
            screenReader.announce('Customise, Import and Export Braille Tables tab opened', 'polite');
          }}
          className={`flex-1 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 min-h-[44px] ${
            activeView === 'customise'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Customise, Import &amp; Export</span>
        </button>
      </div>

      {/* Status Notification */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 shrink-0 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
            )}
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 1: BROWSE & SELECT TABLES                                    */}
      {/* ================================================================= */}
      {activeView === 'browse' && (
        <>
          {/* Compact Active Table Banner + Collapsible Live Tester */}
          <section
            className="p-3 sm:p-3.5 bg-slate-900 border border-slate-800 rounded-2xl space-y-2.5 shrink-0"
            aria-label="Active Braille table and live translation tester"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-slate-400">
                  Active Table · Sorted Alphabetically A–Z ({filteredTables.length} of {allTables.length} shown)
                </div>
                <div className="text-sm sm:text-base font-bold text-white truncate">
                  {getTableMetaById(currentTableId).name}
                  <span className="text-xs font-normal text-amber-300 ml-2">
                    {getTableMetaById(currentTableId).language} · {getTableMetaById(currentTableId).grade}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowLiveTester((prev) => {
                    const next = !prev;
                    screenReader.announce(next ? 'Live translation tester expanded' : 'Live translation tester collapsed', 'polite');
                    return next;
                  });
                }}
                aria-expanded={showLiveTester}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 transition min-h-[42px] cursor-pointer"
              >
                {showLiveTester ? 'Hide Live Tester' : 'Test Active Table'}
              </button>
            </div>

            {showLiveTester && (
              <div className="pt-2 border-t border-slate-800 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label htmlFor="tableTestInput" className="text-xs font-bold text-amber-400 shrink-0">
                    Test Text:
                  </label>
                  <input
                    id="tableTestInput"
                    type="text"
                    value={samplePreviewText}
                    onChange={e => {
                      setUserEditedSample(true);
                      setSamplePreviewText(e.target.value);
                    }}
                    placeholder="Type print text to test active table..."
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none min-h-[44px]"
                  />
                  {userEditedSample && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserEditedSample(false);
                        setSamplePreviewText(DEFAULT_SAMPLES_BY_TABLE[currentTableId] || 'Hello SBraille 123');
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 border border-slate-700 min-h-[44px]"
                    >
                      Reset Sample
                    </button>
                  )}
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                      Braille Dots Output (Unicode):
                    </span>
                    <span className="font-mono text-xs text-emerald-400">
                      6-Dot BRF Keys: {activePreview.ascii || '(empty)'}
                    </span>
                  </div>
                  <div
                    className="font-mono text-2xl text-amber-300 braille-font tracking-widest break-all"
                    aria-label={`Braille dots: ${activeDotsPreview}`}
                  >
                    {activePreview.unicode || '⠀'}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono break-words">
                    Dots: {activeDotsPreview}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Search, Category Filter & Alphabetical A–Z Quick Jump Bar */}
          <div className="space-y-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={`Search 330+ languages and ${allTables.length} Braille tables by language, name, or grade (e.g. Urdu, Arabic, English, Swahili, Turkish)...`}
                className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none min-h-[46px]"
                aria-label="Search 330+ languages and 372 Braille tables"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white rounded-lg min-h-[36px] min-w-[36px] flex items-center justify-center"
                  aria-label="Clear search query"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none" role="tablist" aria-label="Filter tables by language group">
              {categories.map(c => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition min-h-[40px] cursor-pointer ${
                    selectedCategory === c.id
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Alphabetical Quick-Jump Index Bar */}
            {alphabeticalGroups.length > 1 && (
              <nav
                aria-label="Jump alphabetically to Braille tables by starting letter"
                className="flex items-center gap-1 overflow-x-auto py-0.5 scrollbar-none"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                  A–Z:
                </span>
                {alphabeticalGroups.map(([letter, items]) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(`sbraille-table-group-${letter}`);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                      screenReader.announce(`Jumped to letter ${letter}, ${items.length} ${items.length === 1 ? 'table' : 'tables'}`, 'polite');
                    }}
                    className="min-w-[32px] h-8 px-2 rounded-lg bg-slate-900 hover:bg-amber-500 hover:text-slate-950 border border-slate-800 text-xs font-bold text-slate-200 transition flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label={`Jump to letter ${letter} (${items.length} tables)`}
                  >
                    {letter}
                  </button>
                ))}
              </nav>
            )}
          </div>

          {/* Alphabetical Grouped 2-Column Directory */}
          <div className="flex-1 overflow-y-auto space-y-5 pb-6 pr-0.5" role="listbox" aria-label="Alphabetical Directory of 330+ Languages and Braille Tables">
            {filteredTables.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm bg-slate-900 border border-slate-800 rounded-2xl">
                No tables found matching &ldquo;{searchQuery || selectedCategory}&rdquo;.
              </div>
            ) : (
              alphabeticalGroups.map(([letter, groupTables]) => (
                <section
                  key={letter}
                  id={`sbraille-table-group-${letter}`}
                  aria-label={`Tables starting with ${letter}`}
                  className="space-y-2.5"
                >
                  <div className="sticky top-0 z-10 flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-950/95 border border-slate-800 backdrop-blur-xs">
                    <h2 className="text-xs font-extrabold tracking-widest uppercase text-amber-400">
                      {letter}
                    </h2>
                    <span className="text-[11px] font-medium text-slate-400">
                      {groupTables.length} {groupTables.length === 1 ? 'table' : 'tables'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {groupTables.map(table => {
                      const isSelected = table.id === currentTableId;
                      return (
                        <div
                          key={table.id}
                          className={`rounded-2xl border transition flex flex-col justify-between gap-3 p-3.5 ${
                            isSelected
                              ? 'bg-amber-500/15 border-amber-400 text-white'
                              : 'bg-slate-900 hover:bg-slate-800/80 border-slate-800 text-slate-200'
                          }`}
                        >
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleChoose(table)}
                            className="text-left w-full flex items-start justify-between gap-2 focus:outline-none cursor-pointer"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-sm sm:text-base text-white leading-snug">
                                {table.name}
                              </div>
                              <div className="text-xs text-slate-400 mt-1">
                                <span className="text-amber-300/90 font-medium">{table.language}</span>
                                {' · '}
                                <span>{table.grade}</span>
                                {isSelected && <span className="text-emerald-300 font-bold"> · Active</span>}
                                {table.isCustom && <span className="text-emerald-400 font-semibold"> · Custom</span>}
                                {!table.isCustom && table.customRuleCount && table.customRuleCount > 0 && (
                                  <span className="text-sky-300 font-semibold">
                                    {' · '}
                                    {table.customRuleCount} custom {table.customRuleCount === 1 ? 'rule' : 'rules'}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed line-clamp-2">
                                {table.description}
                              </p>
                            </div>
                            {isSelected && <Check className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />}
                          </button>

                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
                            <button
                              type="button"
                              onClick={() => handleChoose(table)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition min-h-[38px] cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 hover:bg-amber-400 hover:text-slate-950 text-white'
                              }`}
                            >
                              {isSelected ? 'Selected' : 'Select'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditForTable(table.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-emerald-300 transition flex items-center gap-1 min-h-[38px] cursor-pointer"
                              aria-label={`Edit or customise rules for ${table.name}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleExportLiblouis(table.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 transition flex items-center gap-1 min-h-[38px] cursor-pointer"
                              aria-label={`Export ${table.name} as standard Braille table file (.ctb)`}
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Export</span>
                            </button>

                            {onOpenChart && (
                              <button
                                type="button"
                                onClick={() => onOpenChart(table.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 transition flex items-center gap-1 min-h-[38px] cursor-pointer"
                                aria-label={`View Braille Chart for ${table.name}`}
                              >
                                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Chart</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: CUSTOMISE, EDIT, IMPORT & EXPORT BRAILLE TABLES           */}
      {/* ================================================================= */}
      {activeView === 'customise' && (
        <div className="flex-1 overflow-y-auto space-y-4 pb-6">
          {/* Card 1: Select Table to Edit + Import / Export / Create Actions */}
          <section
            className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-4"
            aria-labelledby="customise-select-heading"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 id="customise-select-heading" className="text-sm sm:text-base font-bold text-white">
                  1. Choose, Import, Create, or Export a Braille Table
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Edit any of the {allTables.length} built-in tables (such as Urdu Pakistan or UEB), create your own custom table, or import existing Braille table files.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateForm(prev => !prev)}
                aria-expanded={showCreateForm}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 min-h-[44px] shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{showCreateForm ? 'Close New Table Form' : 'Create New Table'}</span>
              </button>
            </div>

            {/* Target Table Picker */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="targetTableSelect" className="block text-xs font-bold text-amber-300">
                  Table Currently Open for Editing / Exporting:
                </label>
                <select
                  id="targetTableSelect"
                  value={targetTableId}
                  onChange={e => {
                    setTargetTableId(e.target.value as LiblouisTableId);
                    setEditingRuleId(null);
                    setConfirmAction(null);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                >
                  {allTables.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} {t.isCustom ? '(Custom)' : ''} {t.customRuleCount ? `(${t.customRuleCount} rules)` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTable(targetTableId);
                    screenReader.announce(`Activated ${targetTableMeta.name} for document translation`, 'assertive');
                  }}
                  disabled={currentTableId === targetTableId}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold min-h-[44px] flex items-center gap-1.5 transition ${
                    currentTableId === targetTableId
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>{currentTableId === targetTableId ? 'Currently Active Table' : 'Use This Table Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportLiblouis(targetTableId)}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-sky-300 min-h-[44px] flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export Table (.ctb)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportJson(targetTableId)}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 min-h-[44px] flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>

            {/* Import Existing Table Strip */}
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1.5 flex-1">
                <div className="text-xs font-bold text-sky-300">
                  Import Existing Braille Table (.ctb, .utb, .cti, .uti, .txt, or .json)
                </div>
                <label htmlFor="importBaseTableSelect" className="block text-[11px] text-slate-400">
                  Optional base table for fallback rules when importing standard (.ctb/.utb) files:
                </label>
                <select
                  id="importBaseTableSelect"
                  value={importBaseTableId}
                  onChange={e => setImportBaseTableId(e.target.value as BuiltInLiblouisTableId | 'none')}
                  className="w-full sm:max-w-sm bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white min-h-[44px]"
                >
                  <option value="none">Standalone (Use only imported file rules)</option>
                  {LIBLOUIS_TABLES.map(t => (
                    <option key={t.id} value={t.id}>
                      Inherit fallback rules from {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => importFileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-1.5 min-h-[44px] shrink-0"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Import Table File</span>
              </button>
            </div>

            {/* Create New Custom Table Form */}
            {showCreateForm && (
              <form
                onSubmit={handleCreateCustomTable}
                className="p-4 rounded-xl bg-slate-950 border border-amber-500/40 space-y-3"
                aria-label="Create a new custom Braille table"
              >
                <h3 className="text-sm font-bold text-amber-300">Create New Custom Braille Table</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="newTableName" className="block text-xs font-semibold text-slate-300">
                      Table Name (Required):
                    </label>
                    <input
                      id="newTableName"
                      type="text"
                      value={newTableName}
                      onChange={e => setNewTableName(e.target.value)}
                      placeholder="e.g. My Custom Urdu Study Table"
                      className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="newTableBase" className="block text-xs font-semibold text-slate-300">
                      Base Table to Inherit Rules From:
                    </label>
                    <select
                      id="newTableBase"
                      value={newTableBaseId}
                      onChange={e => setNewTableBaseId(e.target.value as BuiltInLiblouisTableId | 'none')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                    >
                      <option value="none">Blank Standalone Table (No Base Rules)</option>
                      {LIBLOUIS_TABLES.map(t => (
                        <option key={t.id} value={t.id}>
                          Based on {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="newTableLang" className="block text-xs font-semibold text-slate-300">
                      Language Label:
                    </label>
                    <input
                      id="newTableLang"
                      type="text"
                      value={newTableLanguage}
                      onChange={e => setNewTableLanguage(e.target.value)}
                      placeholder="e.g. Urdu, English, Punjabi"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="newTableGrade" className="block text-xs font-semibold text-slate-300">
                      Grade / Style Label:
                    </label>
                    <input
                      id="newTableGrade"
                      type="text"
                      value={newTableGrade}
                      onChange={e => setNewTableGrade(e.target.value)}
                      placeholder="e.g. Grade 2 Custom"
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="newTableCat" className="block text-xs font-semibold text-slate-300">
                      Category:
                    </label>
                    <select
                      id="newTableCat"
                      value={newTableCategory}
                      onChange={e => setNewTableCategory(e.target.value as LiblouisTableMeta['category'])}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                    >
                      <option value="middle-east">Urdu &amp; Middle East</option>
                      <option value="english">English</option>
                      <option value="european">European</option>
                      <option value="asian">Asian</option>
                      <option value="technical">Math &amp; Tech</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="newTableDesc" className="block text-xs font-semibold text-slate-300">
                      Description (Optional):
                    </label>
                    <input
                      id="newTableDesc"
                      type="text"
                      value={newTableDesc}
                      onChange={e => setNewTableDesc(e.target.value)}
                      placeholder="Short note about this table..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold min-h-[44px]"
                  >
                    Save New Table
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Card 2: Add / Edit a Braille Dot Rule */}
          <section
            className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3.5"
            aria-labelledby="rule-editor-heading"
          >
            <div>
              <h2 id="rule-editor-heading" className="text-sm sm:text-base font-bold text-white">
                2. {editingRuleId ? 'Edit Braille Rule' : 'Add or Override a Braille Rule'} in {targetTableMeta.name}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Assign custom Braille dots to any symbol, letter, contraction, or whole word. Custom rules take priority over built-in defaults.
              </p>
            </div>

            <div
              id="table-rule-dots-tip"
              className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-xs text-slate-300 flex items-start gap-2"
            >
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong>How to enter dots:</strong> Type dot numbers 1 to 6 for one cell (e.g.{' '}
                <code className="text-amber-300 font-mono">146</code>), separate multiple cells with a space (e.g.{' '}
                <code className="text-amber-300 font-mono">5 1234</code> for Dot 5 + Dots 1-2-3-4), or enter Braille dots directly (e.g.{' '}
                <code className="text-amber-300 font-mono braille-font">⠐⠏</code>).
              </div>
            </div>

            <form onSubmit={handleSaveRule} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="rulePrintInput" className="block text-xs font-semibold text-slate-200">
                    Print Character, Word, or Sign:
                  </label>
                  <input
                    ref={rulePrintInputRef}
                    id="rulePrintInput"
                    type="text"
                    value={rulePrint}
                    onChange={e => setRulePrint(e.target.value)}
                    placeholder="e.g. ©, پاکستان, knowledge"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="ruleScopeSelect" className="block text-xs font-semibold text-slate-200">
                    When to Apply Rule:
                  </label>
                  <select
                    id="ruleScopeSelect"
                    value={ruleScope}
                    onChange={e => setRuleScope(e.target.value as CustomRuleScope)}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                  >
                    <option value="always">Anywhere / Symbol (always)</option>
                    <option value="word">Whole Word Only (word)</option>
                    <option value="prefix">Word Beginning (begword)</option>
                    <option value="suffix">Word Ending (endword)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="ruleDotsInput" className="block text-xs font-semibold text-slate-200">
                    Braille Dots:
                  </label>
                  <input
                    id="ruleDotsInput"
                    type="text"
                    value={ruleDots}
                    onChange={e => setRuleDots(e.target.value)}
                    aria-describedby="table-rule-dots-tip rule-dots-preview"
                    placeholder="e.g. 45 14 or 146 or ⠘⠉"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-sm font-mono text-white min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="ruleNoteInput" className="block text-xs font-semibold text-slate-300">
                    Description / Note (Optional):
                  </label>
                  <input
                    id="ruleNoteInput"
                    type="text"
                    value={ruleNote}
                    onChange={e => setRuleNote(e.target.value)}
                    placeholder="e.g. Copyright symbol, Personal abbreviation"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {editingRuleId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRuleId(null);
                        setRulePrint('');
                        setRuleDots('');
                        setRuleNote('');
                        setRuleScope('always');
                      }}
                      className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 min-h-[44px]"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition min-h-[44px] flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>{editingRuleId ? 'Update Rule' : 'Save Rule'}</span>
                  </button>
                </div>
              </div>

              {/* Live Parsed Dots Preview */}
              <div
                id="rule-dots-preview"
                aria-live="polite"
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2"
              >
                {parsedRuleDots ? (
                  parsedRuleDots.error ? (
                    <span className="text-rose-300 font-semibold">{parsedRuleDots.error}</span>
                  ) : (
                    <>
                      <span className="text-emerald-300 font-semibold">
                        Live Preview:{' '}
                        <span className="braille-font text-xl text-amber-300 ml-1 tracking-widest">
                          {parsedRuleDots.unicode}
                        </span>
                      </span>
                      <span className="font-mono text-sky-300">{parsedRuleDots.dotsLabel}</span>
                      <span className="font-mono text-slate-400">BRF: {parsedRuleDots.ascii}</span>
                    </>
                  )
                ) : (
                  <span className="text-slate-400">
                    Type dot numbers above to preview the Braille cells before saving.
                  </span>
                )}
              </div>
            </form>

            {/* Quick Live Test for Target Table */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label htmlFor="customTableLiveTest" className="text-xs font-semibold text-slate-300 shrink-0">
                  Test {targetTableMeta.name}:
                </label>
                <input
                  id="customTableLiveTest"
                  type="text"
                  value={samplePreviewText}
                  onChange={e => {
                    setUserEditedSample(true);
                    setSamplePreviewText(e.target.value);
                  }}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs sm:text-sm text-white min-h-[42px]"
                  placeholder="Type text to verify your custom rules..."
                />
              </div>
              <div className="text-xs text-slate-300 flex flex-wrap items-center gap-3 px-1">
                <span className="braille-font text-xl text-amber-300 tracking-widest">
                  {targetTestPreview.unicode || '⠀'}
                </span>
                <span className="font-mono text-slate-400">
                  {asciiToDotsLabel(targetTestPreview.ascii.slice(0, 18))}
                </span>
              </div>
            </div>
          </section>

          {/* Card 3: Active Custom Rules on Selected Table */}
          <section
            className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3"
            aria-labelledby="custom-rules-list-heading"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="custom-rules-list-heading" className="text-sm sm:text-base font-bold text-white">
                  3. Custom Rules in {targetTableMeta.name} ({targetRules.length})
                </h2>
                <p className="text-xs text-slate-400">
                  All rules added, imported, or saved from Export Unknown Characters appear here.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!targetCustomTable && targetRules.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('reset-overrides')}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 border border-slate-700 text-xs font-semibold text-rose-300 flex items-center gap-1.5 min-h-[44px]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Table to Defaults</span>
                  </button>
                )}

                {targetCustomTable && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('delete-table')}
                    className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-semibold text-rose-300 flex items-center gap-1.5 min-h-[44px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete Custom Table</span>
                  </button>
                )}
              </div>
            </div>

            {/* Accessible Inline Confirmation Banner (No window.confirm) */}
            {confirmAction && (
              <div
                role="alertdialog"
                aria-label="Confirm table action"
                className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <span className="text-rose-100 font-semibold">
                  {confirmAction === 'reset-overrides'
                    ? `Remove all ${targetRules.length} custom overrides from ${targetTableMeta.name}?`
                    : `Permanently delete custom table "${targetTableMeta.name}"?`}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmAction(null)}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold min-h-[40px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDestructive}
                    className="px-3 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold min-h-[40px]"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )}

            {targetRules.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 text-center">
                No custom rules saved on {targetTableMeta.name} yet. Add a rule in Step 2 or pick a built-in sign below to override it.
              </div>
            ) : (
              <div className="space-y-2" role="list" aria-label="Custom rules list">
                {targetRules.map(rule => (
                  <div
                    key={rule.id}
                    role="listitem"
                    className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-3 min-w-0">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 font-bold text-sm text-white">
                        {rule.print}
                      </span>
                      <span className="braille-font text-2xl text-amber-300 tracking-widest">
                        {asciiToUnicode(rule.ascii) || '⠀'}
                      </span>
                      <div className="text-xs text-slate-400">
                        <span className="font-mono text-sky-300">{asciiToDotsLabel(rule.ascii)}</span>
                        {' · '}
                        <span>{SCOPE_LABELS[rule.scope]}</span>
                        {rule.note && <> · <span>{rule.note}</span></>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditExistingRule(rule)}
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 min-h-[40px] flex items-center gap-1"
                        aria-label={`Edit rule for ${rule.print}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExistingRule(rule)}
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-xs font-semibold text-rose-300 min-h-[40px] flex items-center gap-1"
                        aria-label={`Delete rule for ${rule.print}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Card 4: Browse Built-In Table Entries to Override */}
          <section
            className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-3"
            aria-labelledby="override-builtin-heading"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 id="override-builtin-heading" className="text-sm sm:text-base font-bold text-white">
                  4. Pick an Existing Sign from {targetTableMeta.name} to Customise
                </h2>
                <p className="text-xs text-slate-400">
                  Search any letter, punctuation mark, or contraction below and tap Override Dots to modify it.
                </p>
              </div>
              <input
                type="search"
                value={signFilter}
                onChange={e => setSignFilter(e.target.value)}
                placeholder="Search sign or dot number..."
                aria-label="Filter built-in signs to override"
                className="w-full sm:w-64 bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white min-h-[44px]"
              />
            </div>

            {browsableSignEntries.length === 0 ? (
              <div className="p-4 text-xs text-slate-400 text-center bg-slate-950/60 rounded-xl border border-slate-800">
                No matching built-in signs found.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                {browsableSignEntries.map((entry, idx) => (
                  <div
                    key={`${entry.print}-${entry.ascii}-${idx}`}
                    className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-bold text-sm text-white truncate max-w-[90px]">{entry.print}</span>
                      <span className="braille-font text-lg text-amber-300 shrink-0">{entry.unicode}</span>
                      <span className="text-[11px] font-mono text-slate-400 truncate">{entry.dots}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadBuiltInSignToOverride(entry.print, entry.ascii, entry.note)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-xs font-semibold text-amber-300 transition min-h-[38px] shrink-0"
                    >
                      Override Dots
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
