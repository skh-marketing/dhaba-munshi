import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, MicOff, PackageCheck, Send, Sparkles, X } from 'lucide-react';
import { MenuItem, StockItem, VoiceParseResult } from '../types';
import { parseVoiceCommand } from '../utils/voiceParser';

interface VoiceOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  menuItems: MenuItem[];
  stockItems: StockItem[];
  onConfirmVoiceOrder: (params: {
    tableLabel: string;
    items: { menuItem: MenuItem; quantity: number }[];
  }) => number;
}

const SAMPLE_PHRASES = [
  'Table 3 pe 2 Biryani, 1 Chai',
  'Table 5 pe 1 Zinger Burger, 2 Paratha',
  'Cheeni kitni bachi hai?',
  'Chicken kitna bacha hai?',
];

export function VoiceOrderModal({
  isOpen,
  onClose,
  menuItems,
  stockItems,
  onConfirmVoiceOrder,
}: VoiceOrderModalProps) {
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<VoiceParseResult | null>(null);
  const [confirmedToken, setConfirmedToken] = useState<number | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsListening(false);
      setSpeechError(null);
      setConfirmedToken(null);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAnalyze = (textToParse: string) => {
    setConfirmedToken(null);
    setSpeechError(null);
    const result = parseVoiceCommand(textToParse, menuItems);
    setParseResult(result);
  };

  const startVoiceRecognition = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError(
        'Is browser mein live Mic support nahi hai. Neeche likh kar ya sample button daba kar check karen.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = 'en-PK';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      setIsListening(true);
      setSpeechError(null);
      setConfirmedToken(null);

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((res: any) => res[0].transcript)
          .join(' ');
        setInputText(transcript);
        if (event.results[event.results.length - 1].isFinal) {
          setIsListening(false);
          handleAnalyze(transcript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setSpeechError('Mic se awaz clear nahi aayi. Neeche type karen ya sample dabayen.');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechError('Mic start nahi ho saka. Neeche command likh kar Run dabayen.');
    }
  };

  const stopVoiceRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  };

  const handleConfirmOrder = () => {
    if (parseResult?.type !== 'order') return;
    const tokenNo = onConfirmVoiceOrder({
      tableLabel: parseResult.tableLabel,
      items: parseResult.items,
    });
    setConfirmedToken(tokenNo);
    setInputText('');
  };

  const queriedStock =
    parseResult?.type === 'stock_query'
      ? stockItems.find((s) => s.id === parseResult.stockId)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Voice Order aur Stock Sawal"
    >
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl w-full max-w-lg p-6 space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Bol Kar Order / Stock Puchen
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Mic dabayen aur bolen: "Table 3 pe 2 Biryani, 1 Chai" ya "Cheeni kitni bachi hai?"
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Band karein"
            className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Big Mic Trigger */}
        <div className="flex flex-col items-center py-2">
          <button
            type="button"
            onClick={isListening ? stopVoiceRecognition : startVoiceRecognition}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              isListening
                ? 'bg-red-600 text-white ring-8 ring-red-100 scale-105'
                : 'bg-orange-600 hover:bg-orange-700 text-white ring-8 ring-orange-50'
            }`}
            aria-label={isListening ? 'Sunna band karein' : 'Bolna shuru karein'}
          >
            {isListening ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
          </button>
          <p className="mt-3 text-sm font-bold text-slate-700">
            {isListening ? 'Sun raha hoon... Bolen!' : 'Mic dabayen aur bolen'}
          </p>
          {speechError && (
            <p className="mt-2 text-xs text-center text-orange-700 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2">
              {speechError}
            </p>
          )}
        </div>

        {/* Text Command Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAnalyze(inputText);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Yahan likh bhi sakte hain (e.g. Table 3 pe 2 Biryani, 1 Chai)"
            className="flex-1 min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
          <button
            type="submit"
            className="min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            Samjhen
          </button>
        </form>

        {/* Quick 1-Tap Demo Phrases */}
        <div>
          <p className="text-xs font-semibold text-slate-500 mb-2">
            Jaldi Test Karne Ke Liye Tap Karein:
          </p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => {
                  setInputText(phrase);
                  handleAnalyze(phrase);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-orange-50 hover:text-orange-700 border border-slate-200 hover:border-orange-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer text-left"
              >
                "{phrase}"
              </button>
            ))}
          </div>
        </div>

        {/* Result Box */}
        {confirmedToken !== null && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <p className="text-base font-extrabold text-emerald-900">
                Order Add Ho Gaya! (Token #{confirmedToken})
              </p>
              <p className="text-sm text-emerald-700">
                Kitchen slip ban gayi hai aur stock update ho gaya hai.
              </p>
            </div>
          </div>
        )}

        {parseResult?.type === 'order' && confirmedToken === null && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-orange-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Order Samajh Aa Gaya
              </span>
              <span className="text-base font-extrabold text-slate-900">
                {parseResult.tableLabel}
              </span>
            </div>

            <ul className="space-y-1.5 bg-white rounded-xl p-3 border border-orange-100">
              {parseResult.items.map(({ menuItem, quantity }) => (
                <li
                  key={menuItem.id}
                  className="flex items-center justify-between text-base font-bold text-slate-900"
                >
                  <span>
                    {quantity}x {menuItem.name}
                  </span>
                  <span className="font-mono tabular-nums">
                    Rs. {(menuItem.price * quantity).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={handleConfirmOrder}
              className="w-full min-h-[50px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-base cursor-pointer"
            >
              Kitchen Slip Mein Bhejen (Rs.{' '}
              {parseResult.items
                .reduce((sum, entry) => sum + entry.menuItem.price * entry.quantity, 0)
                .toLocaleString()}
              )
            </button>
          </div>
        )}

        {parseResult?.type === 'stock_query' && queriedStock && (
          <div className="bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-orange-600 flex items-center justify-center shrink-0">
                <PackageCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-300">Stock Ka Jawab</p>
                <p className="text-lg font-extrabold">
                  {queriedStock.name}: {queriedStock.quantity.toFixed(2)} {queriedStock.unit} bachi hai
                </p>
                {queriedStock.quantity <= queriedStock.lowThreshold && (
                  <p className="text-xs font-bold text-red-400 mt-0.5">
                    {queriedStock.lowWarningText}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {parseResult?.type === 'unknown' && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm font-semibold text-red-800">
            {parseResult.message}
          </div>
        )}
      </div>
    </div>
  );
}
