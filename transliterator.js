document.addEventListener('DOMContentLoaded', function() {
    const inputText = document.getElementById('input-text');
    const outputText = document.getElementById('output-text');
    const transliterateBtn = document.getElementById('transliterate-btn');
    const clearBtn = document.getElementById('clear-btn');
    const copyBtn = document.getElementById('copy-btn');

    // --- Transliteration Maps and Arrays ---

    // Language detection patterns
    const languagePatterns = {
        hindi: /[\u0900-\u097F]/, // Devanagari
        japanese: /[\u3040-\u30FF]/, // Hiragana & Katakana
        korean: /[\uAC00-\uD7AF]/ // Hangul Syllables
    };

    // Hindi Mapping (ISO 15919/IAST inspired, simplified)
    const HINDI_MAP = {
        // Independent vowels
        'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऋ': 'ri',
        // Consonants (Base form, without implicit 'a' yet)
        'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
        'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
        'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
        'ष': 'sh', 'स': 's', 'ह': 'h',
        // Conjuncts (3+ chars must be checked before this map)
        'क्ष': 'ksh', 'त्र': 'tr', 'ज्ञ': 'gy', 'श्र': 'shr', 
        // Matras (Vowel signs)
        'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
        // Special signs
        'ं': 'n', 'ः': 'h', 'ँ': 'm', '़': '', // anusvara, visarga, candrabindu, nukta
        '्': '', // halant/virām
        // Numerals
        '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9'
    };
    // Consonants for checking implicit 'a'
    const CONSONANT_TRANSLITS = ['k', 'kh', 'g', 'gh', 'ng', 'ch', 'chh', 'j', 'jh', 'ny', 't', 'th', 'd', 'dh', 'n', 'p', 'ph', 'b', 'bh', 'm', 'y', 'r', 'l', 'v', 'sh', 's', 'h'];
    const VOWEL_SIGNS_REGEX = /[\u093E-\u094C\u094E-\u094F\u0955-\u0957]/; // Matches matras

    // Japanese Mapping (Simplified Hepburn, with Yōon and TSU)
    const JAPANESE_MAP = {
        // Yōon (2-character combinations) - prioritize these
        'きゃ': 'kya', 'きゅ': 'kyu', 'きょ': 'kyo', 'しゃ': 'sha', 'しゅ': 'shu', 'しょ': 'sho', 'ちゃ': 'cha', 'ちゅ': 'chu', 'ちょ': 'cho', 
        'にゃ': 'nya', 'にゅ': 'nyu', 'にょ': 'nyo', 'ひゃ': 'hya', 'ひゅ': 'hyu', 'ひょ': 'hyo', 'みゃ': 'mya', 'みゅ': 'myu', 'みょ': 'myo',
        'りゃ': 'rya', 'りゅ': 'ryu', 'りょ': 'ryo', 'ぎゃ': 'gya', 'ぎゅ': 'gyu', 'ぎょ': 'gyo', 'じゃ': 'ja', 'じゅ': 'ju', 'じょ': 'jo', 
        'びゃ': 'bya', 'びゅ': 'byu', 'びょ': 'byo', 'ぴゃ': 'pya', 'ぴゅ': 'pyu', 'ぴょ': 'pyo',
        // Katakana Yōon
        'キャ': 'kya', 'キュ': 'kyu', 'キョ': 'kyo', 'シャ': 'sha', 'シュ': 'shu', 'ショ': 'sho', 'チャ': 'cha', 'チュ': 'chu', 'チョ': 'cho', 
        'ニャ': 'nya', 'ニュ': 'nyu', 'ニョ': 'nyo', 'ヒャ': 'hya', 'ヒュ': 'hyu', 'ヒョ': 'hyo', 'ミャ': 'mya', 'ミュ': 'myu', 'ミョ': 'myo',
        'リャ': 'rya', 'リュ': 'ryu', 'リョ': 'ryo', 'ギャ': 'gya', 'ギュ': 'gyu', 'ギョ': 'gyo', 'ジャ': 'ja', 'ジュ': 'ju', 'ジョ': 'jo', 
        'ビャ': 'bya', 'ビュ': 'byu', 'ビョ': 'byo', 'ピャ': 'pya', 'ピュ': 'pyu', 'ピョ': 'pyo',
        
        // Single Kana (Hiragana & Katakana)
        'あ': 'a', 'い': 'i', 'う': 'u', 'え': 'e', 'お': 'o', 'か': 'ka', 'き': 'ki', 'く': 'ku', 'け': 'ke', 'こ': 'ko',
        'さ': 'sa', 'し': 'shi', 'す': 'su', 'せ': 'se', 'そ': 'so', 'た': 'ta', 'ち': 'chi', 'つ': 'tsu', 'て': 'te', 'と': 'to',
        'な': 'na', 'に': 'ni', 'ぬ': 'nu', 'ね': 'ne', 'の': 'no', 'は': 'ha', 'ひ': 'hi', 'ふ': 'fu', 'へ': 'he', 'ほ': 'ho',
        'ま': 'ma', 'み': 'mi', 'む': 'mu', 'め': 'me', 'も': 'mo', 'や': 'ya', 'ゆ': 'yu', 'よ': 'yo', 'ら': 'ra', 'り': 'ri',
        'る': 'ru', 'れ': 're', 'ろ': 'ro', 'わ': 'wa', 'を': 'o', 'ん': 'n', 
        'が': 'ga', 'ぎ': 'gi', 'ぐ': 'gu', 'げ': 'ge', 'ご': 'go', 'ざ': 'za', 'じ': 'ji', 'ず': 'zu', 'ぜ': 'ze', 'ぞ': 'zo', 
        'だ': 'da', 'ぢ': 'ji', 'づ': 'zu', 'で': 'de', 'ど': 'do', 'ば': 'ba', 'び': 'bi', 'ぶ': 'bu', 'べ': 'be', 'ぼ': 'bo', 
        'ぱ': 'pa', 'ぴ': 'pi', 'ぷ': 'pu', 'ぺ': 'pe', 'ぽ': 'po',
        
        'ア': 'a', 'イ': 'i', 'ウ': 'u', 'エ': 'e', 'オ': 'o', 'カ': 'ka', 'キ': 'ki', 'ク': 'ku', 'ケ': 'ke', 'コ': 'ko',
        'サ': 'sa', 'シ': 'shi', 'ス': 'su', 'セ': 'se', 'ソ': 'so', 'タ': 'ta', 'チ': 'chi', 'ツ': 'tsu', 'テ': 'te', 'ト': 'to',
        'ナ': 'na', 'ニ': 'ni', 'ヌ': 'nu', 'ネ': 'ne', 'ノ': 'no', 'ハ': 'ha', 'ヒ': 'hi', 'フ': 'fu', 'ヘ': 'he', 'ホ': 'ho',
        'マ': 'ma', 'ミ': 'mi', 'ム': 'mu', 'メ': 'me', 'モ': 'mo', 'ヤ': 'ya', 'ユ': 'yu', 'ヨ': 'yo', 'ラ': 'ra', 'リ': 'ri',
        'ル': 'ru', 'レ': 're', 'ロ': 'ro', 'ワ': 'wa', 'ヲ': 'o', 'ン': 'n',

        'ー': ':', // Katakana long vowel marker
        'っ': '!', // Small tsu placeholder
        'ッ': '!' // Small tsu placeholder
    };
    
    // Korean Jamo Arrays (Revised Romanization of Korean - RRK)
    const KOREAN_INITIALS = [
        'g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'
    ];
    const KOREAN_MEDIALS = [
        'a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'
    ];
    const KOREAN_FINALS = [
        '', 'g', 'kk', 'ks', 'n', 'nj', 'nh', 'd', 'l', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'b', 'bs', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', 'h'
    ];

    // --- Core Logic Functions ---

    function detectLanguage(char) {
        for (const [lang, pattern] of Object.entries(languagePatterns)) {
            // Use a more robust check for non-letter/non-digit/non-punctuation
            if (pattern.test(char)) {
                return lang;
            }
        }
        return 'other';
    }

    // A. Hindi Transliteration (Fixed Implicit 'a' logic)
    function transliterateHindi(text) {
        let result = '';
        const chars = Array.from(text);
        
        for (let i = 0; i < chars.length; i++) {
            const char = chars[i];
            
            // 1. Check for multi-char conjuncts (must be done first)
            let foundConjunct = false;
            // Only check the top-level conjuncts (length > 1)
            if (char === 'क' && chars[i+1] === '्' && chars[i+2] === 'ष') { // क्ष
                result += HINDI_MAP['क्ष']; i += 2; foundConjunct = true;
            } else if (char === 'त' && chars[i+1] === '्' && chars[i+2] === 'र') { // त्र
                result += HINDI_MAP['त्र']; i += 2; foundConjunct = true;
            } else if (char === 'ज' && chars[i+1] === '्' && chars[i+2] === 'ञ') { // ज्ञ
                result += HINDI_MAP['ज्ञ']; i += 2; foundConjunct = true;
            } else if (char === 'श' && chars[i+1] === '्' && chars[i+2] === 'र') { // श्र
                result += HINDI_MAP['श्र']; i += 2; foundConjunct = true;
            }
            if (foundConjunct) continue;

            // 2. Transliterate single character
            const translit = HINDI_MAP[char];

            if (translit !== undefined) {
                
                // Check if the transliteration is a single consonant
                const isConsonant = CONSONANT_TRANSLITS.includes(translit);
                
                if (isConsonant) {
                    const nextChar = chars[i + 1];
                    const isFollowedByMatra = VOWEL_SIGNS_REGEX.test(nextChar);
                    const isFollowedByHalant = nextChar === '्';
                    
                    
                    const isFollowedByNonDevanagari = !nextChar || !languagePatterns.hindi.test(nextChar);

                    if (isFollowedByMatra || isFollowedByHalant || isFollowedByNonDevanagari) {
                        result += translit; // raw consonant (C)
                    } else {
                        // This handles C + C which now correctly becomes C-a + C (ka-ma)
                        result += translit + 'a'; // implicit 'a' (Ca)
                    }
                } else if (char === 'अ') {
                    // Independent 'अ' is simply 'a'
                    result += translit;
                } else if (char === '्') {
                    // Halant is handled by the preceding consonant's logic (no action here)
                } else {
                    // All other independent vowels, matras, digits, etc.
                    result += translit;
                }
            } else {
                result += char; // Keep non-mapped characters
            }
        }
        return result;
    }

    // B. Japanese Transliteration (Handles Yōon and small TSU)
    function transliterateJapanese(text) {
        let result = '';
        const chars = Array.from(text);
        
        for (let i = 0; i < chars.length; i++) {
            const char = chars[i];
            
            // 1. Check for Yōon (2-character combinations)
            let foundYoon = false;
            if (i + 1 < chars.length) {
                const twoChar = char + chars[i + 1];
                if (JAPANESE_MAP[twoChar]) {
                    result += JAPANESE_MAP[twoChar];
                    i++;
                    foundYoon = true;
                }
            }
            if (foundYoon) continue;
            
            // 2. Transliterate single character
            const translit = JAPANESE_MAP[char];

            if (translit !== undefined) {
                
                // 3. Handle small TSU (Gemination) - '!' placeholder
                if (translit === '!') {
                    const nextChar = chars[i + 1];
                    if (nextChar) {
                        // Try to find Romaji for next 2 chars (for yoon) or 1 char
                        let nextRomaji = JAPANESE_MAP[nextChar];
                        if (!nextRomaji && i + 2 < chars.length) {
                            const nextTwoChar = nextChar + chars[i + 2];
                            nextRomaji = JAPANESE_MAP[nextTwoChar];
                        }
                        
                        if (nextRomaji && nextRomaji.length > 0) {
                            // Double the first consonant of the next syllable (Hepburn)
                            const firstConsonantMatch = nextRomaji.match(/^([kscztdnhmpyrgbp])/)
                            if (firstConsonantMatch) {
                                result += firstConsonantMatch[0];
                            } else {
                                // Special case for 'tsu' -> double 't' (e.g., kitsu-to)
                                result += 't'; 
                            }
                        }
                    }
                } 
                // 4. Handle long vowel marker (Katakana) - ':' placeholder
                else if (translit === ':') {
                        if (result.length > 0) {
                            // Simple logic: double the last appended vowel
                            const lastChar = result.slice(-1);
                            if ('aeiou'.includes(lastChar)) {
                                result += lastChar;
                            } else {
                                // Fallback for non-vowel preceding (e.g., 'n:' in a strange word)
                                result += lastChar; 
                            }
                        }
                }
                else {
                    // Standard single kana
                    result += translit;
                }
            } else {
                result += char; // Keep Kanji, punctuation, etc.
            }
        }
        return result;
    }

    // C. Korean Transliteration (Handles Syllable Decomposition)
    function transliterateKorean(text) {
        let result = '';
        
        for (const char of Array.from(text)) {
            const code = char.charCodeAt(0);
            
            if (code >= 0xAC00 && code <= 0xD7A3) { // Check for Hangul Syllable
                const sylIdx = code - 0xAC00;
                const initialIdx = Math.floor(sylIdx / 588); // 19
                const medialIdx = Math.floor((sylIdx % 588) / 28); // 21
                const finalIdx = sylIdx % 28; // 28
                
                const initial = KOREAN_INITIALS[initialIdx] || '';
                const medial = KOREAN_MEDIALS[medialIdx] || '';
                const final = KOREAN_FINALS[finalIdx] || '';
                
                result += initial + medial + final;
            } else {
                result += char;
            }
        }
        
        return result;
    }


    // --- Main Orchestration and Event Handlers ---

    function transliterateWord(word, language) {
        switch (language) {
            case 'hindi':
                return transliterateHindi(word);
            case 'japanese':
                return transliterateJapanese(word);
            case 'korean':
                return transliterateKorean(word);
            default:
                return word;
        }
    }

    function transliterateText(text) {
        let result = '';
        let currentWord = '';
        let currentLang = 'other';

        // Process the text block by block, based on language
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const lang = detectLanguage(char);
            
            // Simple logic for determining if a character belongs to a script block
            const isScriptChar = lang !== 'other'; 

            if (isScriptChar) {
                // If language changes or we start a new script block
                if (lang !== currentLang && currentWord.length > 0) {
                    result += transliterateWord(currentWord, currentLang);
                    currentWord = char;
                    currentLang = lang;
                } else {
                    currentWord += char;
                    currentLang = lang;
                }
            } else {
                // Non-script character (space, punctuation, English letter, etc.)
                if (currentWord) {
                    result += transliterateWord(currentWord, currentLang);
                    currentWord = '';
                }
                // Add the non-script character directly
                result += char;
                currentLang = 'other'; // Reset language state for the next block
            }
        }

        // Process any remaining word/block
        if (currentWord) {
            result += transliterateWord(currentWord, currentLang);
        }

        return result;
    }

    transliterateBtn.addEventListener('click', function() {
        const input = inputText.value;
        const output = transliterateText(input);
        outputText.textContent = output;
    });

    clearBtn.addEventListener('click', function() {
        inputText.value = '';
        outputText.textContent = '';
    });

    copyBtn.addEventListener('click', function() {
        // Using document.execCommand('copy') for better iframe compatibility
        const tempElement = document.createElement('textarea');
        tempElement.value = outputText.textContent;
        document.body.appendChild(tempElement);
        tempElement.select();
        document.execCommand('copy');
        document.body.removeChild(tempElement);
        
        const originalContent = copyBtn.innerHTML;
        copyBtn.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>Copied!`;
        copyBtn.classList.add('bg-green-500', 'text-white');
        copyBtn.classList.remove('bg-white', 'text-gray-700');
        
        setTimeout(() => {
            copyBtn.innerHTML = originalContent;
            copyBtn.classList.remove('bg-green-500', 'text-white');
            copyBtn.classList.add('bg-white', 'text-gray-700');
        }, 2000);
    });
});