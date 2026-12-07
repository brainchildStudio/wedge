/* Tone rules. Data first (id, text, good/bad), then a small finder per rule.
   Static checks only: regex plus tiny word lists. Conservative on purpose, a missed hit beats a false alarm.
   find(text, kind) returns hits [{s, e, rep, why?}]; rep is the fixed text for that span or null when no safe fix.
   Browser: window.TONE_RULES. Node: module.exports. */
(function (root) {
  'use strict';

  /* ---------- helpers ---------- */
  function jong(ch) {
    var c = ch ? ch.charCodeAt(0) : 0;
    return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : -1;
  }
  function withRieul(ch) { // 하 -> 할
    var c = ch.charCodeAt(0);
    return String.fromCharCode(c + 8);
  }
  function ro(word) { // 로 / 으로
    var j = jong(word.slice(-1));
    return (j <= 0 || j === 8) ? '로' : '으로';
  }
  function scan(rx, text, cb) {
    var out = [], m;
    rx.lastIndex = 0;
    while ((m = rx.exec(text))) {
      if (m[0] === '') { rx.lastIndex++; continue; }
      var h = cb(m);
      if (h) out.push(h);
    }
    return out;
  }
  function stripEnd(s) {
    return s.replace(/[\s.!?。…~"'”’)\]」』]+$/g, '').replace(/[ㅋㅎㅠㅜ]+$/, '');
  }
  var YO_NOUN = /(필요|중요|수요|개요|주요|소요|불필요|핵심요)$/;
  var YO_OK = /^(좋아요|싫어요|아니요|아니오|괜찮아요)$/;
  var NF = /(있음|없음|않음|아님|됨|했음|됐음|가능|불가|필요)$/;

  /* sentence ending class: haeyo | hapsyo | handa | nf | null (unknown, never judged) */
  function classify(sent) {
    var t = stripEnd(String(sent).trim());
    if (!t) return null;
    var last = t.split(/\s+/).pop();
    if (/\s/.test(t) && NF.test(t)) return 'nf';
    if (/(니다|니까|십시오)$/.test(t)) return 'hapsyo';
    if (/요$/.test(t)) {
      if (YO_NOUN.test(t) || YO_OK.test(last)) return null;
      return 'haeyo';
    }
    if (/다$/.test(t) && t.length > 1) {
      var p = t.charAt(t.length - 2);
      if (jong(p) === 4 || /[는있없했됐였았었겠이]/.test(p)) return 'handa';
    }
    return null;
  }
  /* split a line into sentences with offsets */
  function sentences(line) {
    var out = [], rx = /.+?(?:[.!?。]+(?=\s|$)|$)/g, m;
    while ((m = rx.exec(line))) {
      if (m[0] === '') { rx.lastIndex++; continue; }
      var raw = m[0], lead = raw.length - raw.replace(/^\s+/, '').length;
      var body = raw.slice(lead);
      if (body.trim()) out.push({ s: m.index + lead, text: body });
    }
    return out;
  }
  /* last word of a sentence, without trailing punctuation */
  function endSpan(sent) {
    var t = stripEnd(sent.text);
    var i = t.search(/\S+$/);
    return { s: sent.s + Math.max(i, 0), e: sent.s + t.length };
  }

  /* ---------- rules ---------- */
  var ALL = ['button', 'info', 'error'];
  var TXT = ['info', 'error'];

  var RULES = [
    {
      id: 'tr-about', group: 'translationese', sev: 'hint', kinds: ALL,
      name: { en: 'Translationese: "about"', ko: '번역투: ~에 대해' },
      desc: { en: '"에 대해" copies the English "about". A particle or a verb reads shorter.', ko: '영어 about 직역. 조사나 동사로 풀면 짧아짐' },
      bad: '계정에 대해 알려 주세요', good: '계정을 알려 주세요',
      why: { en: 'Copies English "about". Try a particle (을/를) or a verb.', ko: '영어 about 직역. 조사(을/를)나 동사로 풀기' },
      find: function (t) {
        return scan(/에\s?대해서?(?![가-힣])/g, t, function (m) { return { s: m.index, e: m.index + m[0].length, rep: null }; });
      }
    },
    {
      id: 'tr-through', group: 'translationese', sev: 'warn', kinds: ALL,
      name: { en: 'Translationese: "through"', ko: '번역투: ~을 통해' },
      desc: { en: '"을 통해" copies "through". A plain (으)로 is shorter.', ko: '영어 through 직역. (으)로 한 글자로 충분' },
      bad: '이메일을 통해 안내', good: '이메일로 안내',
      why: { en: 'Copies "through". (으)로 says the same in one syllable.', ko: '영어 through 직역. (으)로 한 글자로 충분' },
      find: function (t) {
        return scan(/([가-힣A-Za-z0-9][가-힣A-Za-z0-9\-]*)(을|를)\s?통해서?(?![가-힣])/g, t, function (m) {
          return { s: m.index, e: m.index + m[0].length, rep: m[1] + ro(m[1]) };
        });
      }
    },
    {
      id: 'tr-possible', group: 'translationese', sev: 'warn', kinds: ALL,
      name: { en: 'Translationese: "it is possible to"', ko: '번역투: ~하는 것이 가능' },
      desc: { en: '"하는 것이 가능합니다" copies "it is possible to". Use "할 수 있어요" forms.', ko: '"it is possible to" 직역. ~할 수 있다로 풀기' },
      bad: '업로드하는 것이 가능합니다', good: '업로드할 수 있습니다',
      why: { en: 'Copies "it is possible to". "~할 수 있" is the native form.', ko: '"it is possible to" 직역. ~할 수 있다가 자연스러움' },
      find: function (t) {
        var map = { '합니다': '수 있습니다', '해요': '수 있어요', '하다': '수 있다', '해': '수 있어', '하며': '수 있으며', '하고': '수 있고', '하니': '수 있으니' };
        var out = scan(/(하|되)는\s?것이\s?가능(합니다|해요|하다|하며|하고|하니|해)(?![가-힣])/g, t, function (m) {
          return { s: m.index, e: m.index + m[0].length, rep: (m[1] === '하' ? '할 ' : '될 ') + map[m[2]] };
        });
        if (!out.length) {
          out = scan(/는\s?것이\s?가능(?:합니다|해요|하다)/g, t, function (m) { return { s: m.index, e: m.index + m[0].length, rep: null }; });
        }
        return out;
      }
    },
    {
      id: 'tr-passive', group: 'translationese', sev: 'warn', kinds: ALL,
      name: { en: 'Double passive', ko: '이중 피동: 되어지다·보여지다' },
      desc: { en: '"되어지다", "보여지다", "쓰여지다" stack two passives.', ko: '피동을 두 번 겹친 말. 한 번이면 충분' },
      bad: '설정이 저장되어집니다', good: '설정이 저장됩니다',
      why: { en: 'Two passives stacked. One is enough.', ko: '피동 두 번 겹침. 하나만 쓰기' },
      find: function (t) {
        var maps = [
          [/되어(지|진|집|졌|져)/g, { '지': '되', '진': '된', '집': '됩', '졌': '됐', '져': '돼' }],
          [/보여(지|진|집|졌|져)/g, { '지': '보이', '진': '보인', '집': '보입', '졌': '보였', '져': '보여' }],
          [/쓰여(지|진|집|졌|져)/g, { '지': '쓰이', '진': '쓰인', '집': '쓰입', '졌': '쓰였', '져': '쓰여' }]
        ], out = [];
        maps.forEach(function (p) {
          scan(p[0], t, function (m) { out.push({ s: m.index, e: m.index + m[0].length, rep: p[1][m[1]] }); });
        });
        return out;
      }
    },
    {
      id: 'tr-formal', group: 'translationese', sev: 'hint', kinds: ALL,
      name: { en: 'Stiff links: "에 있어서", "로 인해", "에 의해"', ko: '딱딱한 연결: ~에 있어서·~로 인해·~에 의해' },
      desc: { en: 'Document-style connectors. Spoken Korean uses 때문에, a subject, or nothing.', ko: '문서투 연결어. 때문에나 주어로 풀기' },
      bad: '점검으로 인해 이용이 어려움', good: '점검 때문에 이용이 어려움',
      why: { en: 'Document-style connector. Try 때문에 or restructure.', ko: '문서투 연결어. 때문에로 바꾸거나 문장 구조 바꾸기' },
      find: function (t) {
        var out = scan(/([가-힣A-Za-z0-9]+?)(으로|로)\s?인해서?(?![가-힣])/g, t, function (m) {
          return { s: m.index, e: m.index + m[0].length, rep: m[1] + ' 때문에' };
        });
        scan(/함에\s?있어서?(?![가-힣])|에\s?있어서(?:는|도|의)|에\s?있어서?\s?(?=중요|필수|필요|핵심|가장|매우|유의|주의)|에\s?의해서?(?![가-힣])/g, t, function (m) {
          out.push({ s: m.index, e: m.index + m[0].length, rep: null });
        });
        return out;
      }
    },
    {
      id: 'stiff-words', group: 'translationese', sev: 'hint', kinds: ALL,
      name: { en: 'Stiff words: 귀하, 당신, 바랍니다, 필요로', ko: '굳은 말: 귀하·당신·~바랍니다·필요로' },
      desc: { en: 'Letter-style address and requests. Use plain 내/제 and "해 주세요".', ko: '공문서식 호칭과 요청. 내·제, 해 주세요로' },
      bad: '확인하시기 바랍니다', good: '확인해 주세요',
      why: { en: 'Letter-style wording. Plain address and "해 주세요" read warmer.', ko: '공문서식 말씨. 평이한 호칭과 "해 주세요"가 부드러움' },
      find: function (t) {
        var out = [];
        scan(/([가-힣]+?)(?:해|하여)\s?주시기\s?바랍니다/g, t, function (m) { out.push({ s: m.index, e: m.index + m[0].length, rep: m[1] + '해 주세요' }); });
        scan(/([가-힣]+)하시기\s?바랍니다/g, t, function (m) {
          out.push({ s: m.index, e: m.index + m[0].length, rep: m[1] + '해 주세요' });
        });
        scan(/귀하(?:의|께서|께)?|당신(?:의|이|은|을|도)?/g, t, function (m) { out.push({ s: m.index, e: m.index + m[0].length, rep: null }); });
        scan(/(나|저)의(?![가-힣])/g, t, function (m) { out.push({ s: m.index, e: m.index + m[0].length, rep: m[1] === '나' ? '내' : '제' }); });
        scan(/([가-힣A-Za-z0-9]+)(을|를)\s?필요로\s?(합니다|해요|하다|해)(?![가-힣])/g, t, function (m) {
          out.push({ s: m.index, e: m.index + m[0].length, rep: m[1] + (jong(m[1].slice(-1)) > 0 ? '이' : '가') + ' 필요' + m[3] });
        });
        return dedupeOverlap(out);
      }
    },
    {
      id: 'button-noun', group: 'form', sev: 'warn', kinds: ['button'],
      name: { en: 'Button text in noun form', ko: '버튼·라벨은 명사형' },
      desc: { en: 'Buttons, tabs and labels end as nouns: 저장, 링크 복사. Not 해요 / 합니다 / 하세요.', ko: '버튼·탭·라벨은 명사로 끝내기. 해요·합니다·하세요 형태 지양' },
      bad: '저장하세요', good: '저장',
      why: { en: 'A button names the action as a noun. Sentence endings read like a chat line.', ko: '버튼은 동작을 명사로 짧게. 문장 어미는 대화처럼 읽힘' },
      find: function (t) {
        var c = classify(t);
        if (c !== 'haeyo' && c !== 'hapsyo' && c !== 'handa') return [];
        var tt = t.replace(/\s+$/, '');
        var sp = endSpan({ s: 0, text: t });
        var full = [
          [/^(.+?)(?:해\s?보세요|해보세요)([.!?]*)$/, '$1하기'],
          [/^(.+?)(?:해\s?주세요|해주세요|하세요|해요|합니다|하십시오|합시다|할게요|할래요|한다)([.!?]*)$/, '$1']
        ];
        for (var i = 0; i < full.length; i++) {
          var m = tt.match(full[i][0]);
          if (m && m[1].trim()) {
            var rep = tt.replace(full[i][0], full[i][1].replace('$1', m[1].replace(/\s+$/, '')));
            return [{ s: 0, e: tt.length, rep: rep.replace(/[.!?]+$/, '') }];
          }
        }
        return [{ s: sp.s, e: sp.e, rep: null }];
      }
    },
    {
      id: 'button-punct', group: 'form', sev: 'hint', kinds: ['button'],
      name: { en: 'No end mark on buttons', ko: '버튼 끝 마침표·느낌표' },
      desc: { en: 'Button and label text carries no period or exclamation mark.', ko: '버튼·라벨 끝에 마침표·느낌표 없음' },
      bad: '시작하기!', good: '시작하기',
      why: { en: 'Labels are not sentences. Drop the end mark.', ko: '라벨은 문장이 아님. 끝 부호 빼기' },
      find: function (t) {
        return scan(/(?:(?<!\.)\.|[!！。]+)\s*$/g, t, function (m) { return { s: m.index, e: m.index + m[0].length, rep: '' }; });
      }
    },
    {
      id: 'over-honorific', group: 'form', sev: 'hint', kinds: TXT,
      name: { en: 'Needless honorific: 하실 수', ko: '불필요 높임: ~하실 수 있습니다' },
      desc: { en: 'The service is the subject, not the guest. "하실 수 있습니다" can be "할 수 있습니다".', ko: '사용자를 과하게 높임. 할 수 있습니다로 충분' },
      bad: '여기서 확인하실 수 있습니다', good: '여기서 확인할 수 있습니다',
      why: { en: 'The extra 시 adds distance. "할 수 있" is enough.', ko: '시가 거리를 둠. "할 수 있"으로 충분' },
      find: function (t) {
        return scan(/([가-힣])(으?)실\s수\s?(있|없)/g, t, function (m) {
          var c = m[1], len = c.length + m[2].length + 1, rep = null;
          if (m[2]) rep = c + '을';
          else if (jong(c) === 0 && '계드'.indexOf(c) < 0) rep = withRieul(c);
          return { s: m.index, e: m.index + len, rep: rep };
        });
      }
    },
    {
      id: 'ending-mix', group: 'form', sev: 'warn', kinds: TXT, scope: 'set',
      name: { en: 'Mixed endings in one block', ko: '한 묶음에 어미 섞임' },
      desc: { en: 'One block, one ending: 해요체, 합니다체, 한다체 or noun form. A blank line starts a new block.', ko: '한 묶음은 어미 하나로. 해요체·합니다체·한다체·명사형을 섞지 않기. 빈 줄이 묶음 경계' },
      bad: '저장했어요 / 연결을 확인하십시오', good: '저장했어요 / 연결을 확인해 주세요',
      why: { en: 'The block mixes endings. Pick one and keep it.', ko: '묶음 안에 어미가 섞임. 하나로 맞추기' },
      find: function () { return []; }
    },
    {
      id: 'plain-ending', group: 'form', sev: 'hint', kinds: TXT,
      name: { en: 'Plain (한다) ending', ko: '한다체 어미' },
      desc: { en: 'UI copy talks to the user. 한다체 reads like a diary or a manual.', ko: '화면 문구는 사용자에게 말 건네는 자리. 한다체는 일기·설명서 어조' },
      bad: '화면이 열린다', good: '화면이 열려요',
      why: { en: '한다 style reads like a manual. Use 해요, 합니다 or noun form.', ko: '한다체는 설명서 어조. 해요·합니다·명사형으로' },
      find: function (t) {
        var out = [];
        sentences(t).forEach(function (s) {
          if (classify(s.text) === 'handa') { var sp = endSpan(s); out.push({ s: sp.s, e: sp.e, rep: null }); }
        });
        return out;
      }
    },
    {
      id: 'hype', group: 'tone', sev: 'warn', kinds: ALL,
      name: { en: 'Hype words', ko: '과장어' },
      desc: { en: '혁신적, 획기적, 놀라운, 완벽한, 최고의 and similar. Strong words are removed, soft ones are flagged.', ko: '혁신적·획기적·놀라운·완벽한·최고의 등. 센 말은 지우고, 약한 말은 표시만' },
      bad: '혁신적인 기능으로 편하게', good: '기능으로 편하게',
      why: { en: 'Claims without proof. Show the feature instead.', ko: '근거 없는 수식어. 기능을 그대로 쓰기' },
      find: function (t) {
        var out = scan(/(?:혁신적(?:인|으로)?|획기적(?:인|으로)?|놀라운|압도적(?:인|으로)?|환상적(?:인|으로)?|궁극의|역대급|최강의?|독보적(?:인)?|세계\s?최초|신개념|마법\s?같은|최고의|완벽한)(?![가-힣])\s*/g, t, function (m) {
          return { s: m.index, e: m.index + m[0].length, rep: '' };
        });
        scan(/다양한(?![가-힣])|효과적(?:인|으로)?(?![가-힣])|손쉽게(?![가-힣])|새로운\s?차원|경험을\s?선사|[가-힣]+의\s?모든\s?것/g, t, function (m) {
          out.push({ s: m.index, e: m.index + m[0].length, rep: null });
        });
        return out;
      }
    },
    {
      id: 'exclaim', group: 'tone', sev: 'warn', kinds: TXT,
      name: { en: 'Exclamation overuse', ko: '느낌표 남발' },
      desc: { en: 'One "!" per line at most, and none in errors. Repeats become a period.', ko: '한 줄에 느낌표 하나까지, 오류에는 없음. 반복은 마침표로' },
      bad: '저장됐어요!! 확인해 보세요!', good: '저장됐어요! 확인해 보세요.',
      why: { en: 'Too many "!" read as shouting. Keep one, or none in errors.', ko: '느낌표가 많으면 소리 지르는 듯함. 하나만, 오류엔 없음' },
      find: function (t, kind) {
        var runs = scan(/[!！]+/g, t, function (m) { return { s: m.index, e: m.index + m[0].length, len: m[0].length }; });
        var out = [];
        runs.forEach(function (r, i) {
          if (kind === 'error') out.push({ s: r.s, e: r.e, rep: '.' });
          else if (r.len > 1) out.push({ s: r.s, e: r.e, rep: i === 0 ? '!' : '.' });
          else if (i > 0) out.push({ s: r.s, e: r.e, rep: '.' });
        });
        return out;
      }
    },
    {
      id: 'marks', group: 'tone', sev: 'hint', kinds: ALL,
      name: { en: 'Dots, tildes and jamo fillers', ko: '말줄임·물결·ㅋㅋ' },
      desc: { en: '"..." becomes "…". "~~" becomes "~". ㅋㅋ, ㅎㅎ, ㅠㅠ are removed.', ko: '... 는 …로, ~~는 ~로, ㅋㅋ·ㅎㅎ·ㅠㅠ는 지우기' },
      bad: '불러오는 중...', good: '불러오는 중…',
      why: { en: 'Use the single ellipsis character. Fillers do not fit product copy.', ko: '말줄임은 … 한 글자로. 자모 반복은 제품 문구에 안 맞음' },
      find: function (t) {
        var out = scan(/\.{3,}|(?<!\.)\.\.(?!\.)/g, t, function (m) { return { s: m.index, e: m.index + m[0].length, rep: m[0].length >= 3 ? '…' : '.' }; });
        scan(/~{2,}/g, t, function (m) { out.push({ s: m.index, e: m.index + m[0].length, rep: '~' }); });
        scan(/\s?[ㅋㅎㅠㅜ]{2,}/g, t, function (m) { out.push({ s: m.index, e: m.index + m[0].length, rep: '' }); });
        return out;
      }
    },
    {
      id: 'emdash', group: 'tone', sev: 'hint', kinds: ALL,
      name: { en: 'Em dash', ko: '줄표(U+2014)' },
      desc: { en: 'No em or en dash. Use a hyphen with spaces, a comma, or ~ for ranges.', ko: '줄표·en 대시 쓰지 않기. 공백 하이픈, 쉼표, 범위는 ~' },
      bad: '저장 \u2014 완료', good: '저장 - 완료',
      why: { en: 'Dashes get swapped by tools and add noise. Use " - ", a comma or ~.', ko: '도구가 줄표를 멋대로 바꿔 차이가 지저분해짐. 하이픈·쉼표·~로' },
      find: function (t) {
        return scan(/\s*[\u2014\u2013]\s*/g, t, function (m) {
          var a = t.charAt(m.index - 1), b = t.charAt(m.index + m[0].length);
          var rep = (/\d/.test(a) && /\d/.test(b)) ? '~' : (!a || !b) ? '' : ' - ';
          return { s: m.index, e: m.index + m[0].length, rep: rep };
        });
      }
    },
    {
      id: 'spacing-su', group: 'spacing', sev: 'warn', kinds: ALL,
      name: { en: 'Spacing: ~ㄹ 수 있다', ko: '띄어쓰기: ~ㄹ 수 있다' },
      desc: { en: '"수" is a dependent noun. It takes a space on both sides.', ko: '"수"는 의존 명사. 앞뒤를 띄우기' },
      bad: '볼수있어요', good: '볼 수 있어요',
      why: { en: '"수" is a dependent noun, spaced on both sides.', ko: '"수"는 의존 명사라 앞뒤 띄움' },
      find: function (t) {
        return scan(/([가-힣])(\s?)수(\s?)(있|없)/g, t, function (m) {
          if (!(jong(m[1]) === 8 || m[1] === '을')) return null;
          if (m[2] === ' ' && m[3] === ' ') return null;
          return { s: m.index, e: m.index + m[0].length, rep: m[1] + ' 수 ' + m[4] };
        });
      }
    },
    {
      id: 'spacing-verb', group: 'spacing', sev: 'warn', kinds: ALL,
      name: { en: 'Spacing: noun + 하다, 해 주세요', ko: '띄어쓰기: 명사+하다·해 주세요' },
      desc: { en: '"저장 하기" is one word: 저장하기. "해주세요" takes a space: 해 주세요.', ko: '"저장 하기"는 붙여 쓰기, "해주세요"는 띄어 쓰기' },
      bad: '다운로드 하기 / 확인해주세요', good: '다운로드하기 / 확인해 주세요',
      why: { en: '명사+하다 is one word. 해 주세요 is two.', ko: '명사+하다는 한 단어. 해 주세요는 두 단어' },
      find: function (t) {
        var N = '저장|확인|취소|삭제|설정|선택|입력|등록|수정|공유|다운로드|업로드|검색|로그인|로그아웃|가입|결제|신청|이동|연결|전송|복사|추가|변경|인증|예약|조회|초기화|설치|시작|종료|제출|발송|사용|이용|동의|완료|진행|연동|해제|차단|신고|구독|편집|확대|축소|새로고침|업데이트|재생|정지|준비|동기화|백업|복원';
        var F = '하기|하는|하면|하고|하세요|하십시오|하지|하여|하며|하니|하자|해서|해야|해도|해요|합니다|했어요|했습니다|했다|하다|하려|하실|되기|되는|되면|되고|됩니다|되어|돼요|됐어요|됐습니다|돼서|돼야|되지|할게요|할까요|할래요|해(?=\\s|$|[.!?,])|할(?=\\s)|될(?=\\s)|됐(?=[다어습])';
        var rx = new RegExp('(' + N + ')\\s(' + F + ')', 'g');
        var out = scan(rx, t, function (m) { return { s: m.index, e: m.index + m[0].length, rep: m[1] + m[2] }; });
        scan(/([가-힣])해주(세요|십시오|시기|시겠|시면|실)/g, t, function (m) {
          out.push({ s: m.index + m[1].length, e: m.index + m[0].length, rep: '해 주' + m[2] });
        });
        return dedupeOverlap(out);
      }
    },
    {
      id: 'spacing-unit', group: 'spacing', sev: 'hint', kinds: ALL,
      name: { en: 'Spacing: number + unit', ko: '띄어쓰기: 숫자+단위' },
      desc: { en: 'Units attach to the number: 3개, 10분, 5%.', ko: '단위는 숫자에 붙이기: 3개, 10분, 5%' },
      bad: '3 개 남음 / 10 분', good: '3개 남음 / 10분',
      why: { en: 'A unit sticks to its number in UI copy.', ko: '화면 문구에서 단위는 숫자에 붙임' },
      find: function (t) {
        return scan(/(\d)\s(개월|개|명|원|%|퍼센트|건|분|초|시간|가지|곳)(?=$|[\s.,!?)·~]|[이가을를은는의에도로와과만]|까지|부터|마다|씩)/g, t, function (m) {
          return { s: m.index, e: m.index + m[0].length, rep: m[1] + m[2] };
        });
      }
    },
    {
      id: 'spell', group: 'spelling', sev: 'warn', kinds: ALL,
      name: { en: 'Common misspellings', ko: '자주 틀리는 맞춤법' },
      desc: { en: 'A short list: 안 돼요, 며칠, 할게요, 금세, 웬만하, 설거지 and similar.', ko: '짧은 목록: 안 돼요·며칠·할게요·금세·웬만하·설거지 등' },
      bad: '안되요 / 몇일 / 할께요', good: '안 돼요 / 며칠 / 할게요',
      why: { en: 'Standard spelling differs from the usual slip.', ko: '표준 표기와 다른 흔한 실수' },
      find: function (t) {
        var D = [['안\\s?되요', '안 돼요'], ['않되요', '안 돼요'], ['안돼요', '안 돼요'], ['안\\s?되서', '안 돼서'], ['되요', '돼요'], ['됬', '됐'], ['몇일', '며칠'],
          ['어떻해', '어떡해'], ['설겆이', '설거지'], ['금새', '금세'], ['역활', '역할'], ['왠만', '웬만'], ['웬지', '왠지'], ['오랫만', '오랜만'],
          ['일일히', '일일이'], ['깨끗히', '깨끗이'], ['틈틈히', '틈틈이'], ['희안', '희한'], ['어의없', '어이없'], ['갯수', '개수'], ['윗층', '위층'], ['설레임', '설렘']];
        var out = [];
        D.forEach(function (d) {
          scan(new RegExp(d[0], 'g'), t, function (m) { out.push({ s: m.index, e: m.index + m[0].length, rep: d[1] }); });
        });
        scan(/([할갈볼줄올쓸릴낼놀울살])께(요?)(?![가-힣])/g, t, function (m) {
          out.push({ s: m.index, e: m.index + m[0].length, rep: m[1] + '게' + m[2] });
        });
        return dedupeOverlap(out);
      }
    },
    {
      id: 'error-tone', group: 'tone', sev: 'hint', kinds: ['error'],
      name: { en: 'Error: blame or no next step', ko: '오류: 탓하기·다음 행동 없음' },
      desc: { en: 'Say what happened and what to do. Do not blame the user, do not stop at "an error occurred".', ko: '무슨 일인지와 다음 행동을 쓰기. 사용자 탓 금지, "오류 발생"에서 멈추지 않기' },
      bad: '잘못 입력하셨습니다 / 오류가 발생했습니다', good: '이메일 형식을 확인해 주세요 / 저장하지 못했어요. 다시 시도해 주세요',
      why: { en: 'Blames the user or gives no next step. Name the problem, then the fix.', ko: '사용자 탓이거나 다음 행동이 없음. 문제와 해결 방법을 함께' },
      find: function (t) {
        var out = scan(/(?:잘못|틀리게)\s?(?:입력|선택|누르|눌렀|사용|작성)(?:하셨|하신|했|하)|(?:당신|사용자)(?:의|이)\s?(?:실수|잘못)/g, t, function (m) {
          return { s: m.index, e: m.index + m[0].length, rep: null };
        });
        var whole = /^\s*(?:(?:오류|에러|문제)(?:가|이)\s?발생(?:했습니다|했어요|하였습니다)|(?:요청|처리|저장|전송|로그인|연결|결제)(?:에|을|를)?\s?(?:실패(?:했습니다|했어요|하였습니다)|하지\s?못했(?:습니다|어요)))[.!]*\s*$/;
        if (whole.test(t)) out.push({ s: t.search(/\S/), e: t.replace(/\s+$/, '').length, rep: null });
        return out;
      }
    }
  ];

  function dedupeOverlap(hits) {
    hits.sort(function (a, b) { return a.s - b.s || (b.e - b.s) - (a.e - a.s); });
    var out = [], end = -1;
    hits.forEach(function (h) { if (h.s >= end) { out.push(h); end = h.e; } });
    return out;
  }

  var GROUPS = {
    translationese: { en: 'Translationese', ko: '번역투' },
    form: { en: 'Form and endings', ko: '형태와 어미' },
    tone: { en: 'Tone and marks', ko: '어조와 부호' },
    spacing: { en: 'Spacing', ko: '띄어쓰기' },
    spelling: { en: 'Spelling', ko: '맞춤법' }
  };

  var api = { RULES: RULES, GROUPS: GROUPS, classify: classify, sentences: sentences, endSpan: endSpan, dedupeOverlap: dedupeOverlap };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TONE_RULES = api;
})(typeof window !== 'undefined' ? window : globalThis);
