/* Bản Mây – Hazy Gable Homestay & Coffee · Pricing Calculator (Chốt 20/12/2026) + Gallery Lightbox */
(function () {
  const ROOMS = {
    master: {
      name: 'Phòng Master',
      weekday: 1100000,
      weekend: 1200000,
      holiday: 1200000,
      tet: 1440000,
      group4: 1100000,
      childMid: 500000,
      extraAdult3: 700000,
      maxAdults: 3,
      capNote: '1 căn riêng tư · Chuẩn 2 NL (+ bé <12t; NL thứ 3 từ 12t ngủ ghế tình yêu +700k/đêm)',
    },
    room1: {
      name: 'Phòng số 1 (View săn mây)',
      weekday: 1100000,
      weekend: 1200000,
      holiday: 1200000,
      tet: 1440000,
      group4: 900000,
      childMid: 500000,
      maxAdults: 8,
      capNote: '2–8 khách · Nhóm trên 4 người lớn ưu đãi còn 900.000đ/khách/đêm (trừ Tết)',
    },
    room2: {
      name: 'Phòng số 2 (Gác rộng tiết kiệm)',
      weekday: 1000000,
      weekend: 1100000,
      holiday: 1100000,
      tet: 1320000,
      group4: 850000,
      childMid: 450000,
      maxAdults: 8,
      capNote: '2–8 khách · Nhóm trên 4 người lớn ưu đãi còn 850.000đ/khách/đêm (trừ Tết)',
    },
  };

  function fmt(n) {
    return Math.round(n).toLocaleString('vi-VN') + 'đ';
  }

  function detectTierFromDate(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
    if (isoDate >= '2027-02-06' && isoDate <= '2027-02-10') return 'tet';
    const md = isoDate.slice(5);
    if (['01-01', '04-30', '05-01', '09-02'].includes(md)) return 'holiday';
    const parts = isoDate.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    const dow = dt.getDay(); // 5 = Fri, 6 = Sat
    if (dow === 5 || dow === 6) return 'weekend';
    return 'weekday';
  }

  function calcBanMay(opts) {
    const r = ROOMS[opts.room] || ROOMS.master;
    const nights = Math.max(1, Math.min(14, Number(opts.nights) || 1));
    const adults = Math.max(1, Math.min(r.maxAdults, Number(opts.adults) || 2));
    const kidsMid = Math.max(0, Math.min(6, Number(opts.kidsMid) || 0));
    const kidsFree = Math.max(0, Math.min(4, Number(opts.kidsFree) || 0));
    const tier = opts.tier || 'weekday'; // weekday | weekend | holiday | tet
    const noMeal = Boolean(opts.noMeal);

    let perNightAdult = 0;
    let unitLabel = '';
    if (opts.room === 'master') {
      const unitBase = r[tier] || r.weekday;
      const baseCount = Math.min(adults, 2);
      perNightAdult = baseCount * unitBase;
      if (adults === 3) {
        perNightAdult += r.extraAdult3;
      }
      unitLabel = fmt(unitBase) + '/NL' + (adults === 3 ? ' (+700k NL thứ 3)' : '');
    } else {
      let unitBase = r[tier] || r.weekday;
      if (tier !== 'tet' && adults > 4) {
        unitBase = r.group4;
      }
      perNightAdult = adults * unitBase;
      unitLabel = fmt(unitBase) + '/NL';
    }

    // Solo surcharge on weekend (T7), holiday, tet = +500,000đ/night (weekday & Noel = 0)
    const soloSurchargeNight = adults === 1 && tier !== 'weekday' ? 500000 : 0;

    // Children 3 - <12t
    const kidsNight = kidsMid * r.childMid;

    // Stay-only (no BBQ, no breakfast, no morning drink): -300,000đ / paying adult / night
    const mealDeductNight = noMeal ? adults * 300000 : 0;

    const subTotal = Math.max(0, (perNightAdult + soloSurchargeNight + kidsNight - mealDeductNight) * nights);

    // >=2 nights: -10% on full package (excluding Tet Nguyên Đán)
    const multiNightDiscount = nights >= 2 && tier !== 'tet' && !noMeal ? Math.round(subTotal * 0.1) : 0;
    const total = Math.max(0, subTotal - multiNightDiscount);

    // Deposit: 500,000đ/room, or 30% for groups >=4 guests aged 12+
    const deposit = adults >= 4 ? Math.round(total * 0.3) : 500000;

    return {
      roomName: r.name,
      capNote: r.capNote,
      unitLabel,
      nights,
      adults,
      kidsMid,
      kidsFree,
      tier,
      noMeal,
      soloSurcharge: soloSurchargeNight * nights,
      kidsTotal: kidsNight * nights,
      mealDeduct: mealDeductNight * nights,
      multiNightDiscount,
      total,
      deposit,
    };
  }

  let activeRoot = null;

  window.banMaySelectRoom = function (roomKey) {
    if (!activeRoot) return;
    const sel = activeRoot.querySelector('[data-bm="room"]');
    if (sel) {
      sel.value = roomKey;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const target = document.getElementById('dat-phong') || activeRoot;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  window.initBanMayBooking = function (rootId) {
    const root = document.getElementById(rootId);
    if (!root) return;
    activeRoot = root;

    // Default checkin date to tomorrow if empty
    const checkinEl = root.querySelector('[data-bm="checkin"]');
    const tierEl = root.querySelector('[data-bm="tier"]');
    if (checkinEl && !checkinEl.value) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const y = tomorrow.getFullYear();
      const m = String(tomorrow.getMonth() + 1).padStart(2, '0');
      const d = String(tomorrow.getDate()).padStart(2, '0');
      checkinEl.min = `${y}-${m}-${d}`;
      checkinEl.value = `${y}-${m}-${d}`;
      const autoTier = detectTierFromDate(checkinEl.value);
      if (autoTier && tierEl) tierEl.value = autoTier;
    }

    if (checkinEl && tierEl) {
      checkinEl.addEventListener('change', () => {
        const autoTier = detectTierFromDate(checkinEl.value);
        if (autoTier) tierEl.value = autoTier;
      });
    }

    const getVal = (sel) => {
      const el = root.querySelector(sel);
      if (!el) return '';
      return el.type === 'checkbox' ? el.checked : el.value;
    };

    function update() {
      const roomKey = getVal('[data-bm="room"]') || 'master';
      const adultEl = root.querySelector('[data-bm="adults"]');
      if (adultEl) {
        const maxA = ROOMS[roomKey].maxAdults;
        adultEl.max = String(maxA);
        if (Number(adultEl.value) > maxA) adultEl.value = String(maxA);
        if (Number(adultEl.value) < 1) adultEl.value = '1';
      }

      const res = calcBanMay({
        room: roomKey,
        nights: getVal('[data-bm="nights"]'),
        adults: getVal('[data-bm="adults"]'),
        kidsMid: getVal('[data-bm="kidsMid"]'),
        kidsFree: getVal('[data-bm="kidsFree"]'),
        tier: getVal('[data-bm="tier"]'),
        noMeal: getVal('[data-bm="noMeal"]'),
      });

      const setTxt = (sel, txt) => {
        const el = root.querySelector(sel);
        if (el) el.textContent = txt;
      };

      setTxt('[data-bm-out="total"]', fmt(res.total));
      setTxt('[data-bm-out="deposit"]', fmt(res.deposit));
      setTxt('[data-bm-out="capNote"]', res.capNote);

      const tierNames = {
        weekday: 'Ngày thường (CN–T5)',
        weekend: 'Thứ 6 – Thứ 7',
        holiday: 'Lễ trong năm (giá cuối tuần)',
        tet: 'Tết Nguyên Đán (Mùng 1–5 · +20%)',
      };

      const lines = [];
      lines.push(
        `${res.roomName} · ${res.unitLabel} · ${res.adults} NL${res.kidsMid ? ` + ${res.kidsMid} bé (3–11t)` : ''}${res.kidsFree ? ` + ${res.kidsFree} bé <3t (miễn phí)` : ''} · ${res.nights} đêm (${tierNames[res.tier]})`
      );
      if (res.kidsTotal > 0) lines.push(`+ Phụ thu trẻ em (3–11t): +${fmt(res.kidsTotal)}`);
      if (res.soloSurcharge > 0) lines.push(`+ Phụ thu đi 1 mình (cuối tuần / Lễ / Tết): +${fmt(res.soloSurcharge)}`);
      if (res.mealDeduct > 0) lines.push(`− Chỉ lưu trú không ăn uống (−300.000đ/người/đêm): −${fmt(res.mealDeduct)}`);
      if (res.multiNightDiscount > 0) lines.push(`− Ưu đãi ở từ 2 đêm gói trọn gói (−10%): −${fmt(res.multiNightDiscount)}`);
      if (res.nights >= 2 && res.noMeal && res.tier !== 'tet') {
        lines.push('ℹ Ưu đãi giảm 10% từ 2 đêm áp dụng cho gói trọn gói.');
      }

      const breakEl = root.querySelector('[data-bm-out="breakdown"]');
      if (breakEl) breakEl.innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
      root._lastCalc = res;
    }

    root.querySelectorAll('[data-bm]').forEach((el) => {
      el.addEventListener('change', update);
      el.addEventListener('input', update);
    });

    const copyBtn = root.querySelector('[data-bm-action="copy"]');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const r = root._lastCalc;
        const checkin = getVal('[data-bm="checkin"]') || 'chưa chọn ngày';
        const guestName = getVal('[data-bm="guestName"]') || 'Khách đặt từ Website';
        const tierMap = {
          weekday: 'Ngày thường',
          weekend: 'Thứ 6 – Thứ 7',
          holiday: 'Dịp Lễ (giá cuối tuần)',
          tet: 'Tết Nguyên Đán (Mùng 1–5)',
        };
        const msg = [
          '=== ĐẶT PHÒNG BẢN MÂY – HAZY GABLE ===',
          `• Khách: ${guestName}`,
          `• Hạng phòng: ${r.roomName}`,
          `• Ngày nhận phòng: ${checkin} (${r.nights} đêm · ${tierMap[r.tier]})`,
          `• Số khách: ${r.adults} người lớn${r.kidsMid ? `, ${r.kidsMid} bé (3–11t)` : ''}${r.kidsFree ? `, ${r.kidsFree} bé <3t` : ''}`,
          `• Gói dịch vụ: ${r.noMeal ? 'Chỉ lưu trú (trừ 300k/người/đêm — không BBQ, không ăn sáng, không cafe)' : 'Trọn gói (Phòng + BBQ tối tự nướng + Ăn sáng mì tôm trứng + 1 thức uống sáng + Đậu xe miễn phí)'}`,
          `• Tạm tính tổng: ${fmt(r.total)} · Cọc giữ phòng: ${fmt(r.deposit)}`,
          '→ Nhờ Bé Mây kiểm tra lịch trống giúp mình nhé!',
        ].join('\n');

        const doneToast = () => {
          const old = copyBtn.textContent;
          copyBtn.textContent = '✓ Đã copy đơn! Mở Zalo 0779 721 107 để dán gửi';
          setTimeout(() => {
            copyBtn.textContent = old;
          }, 3000);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).then(doneToast).catch(() => {
            window.prompt('Copy nội dung đặt phòng gửi Zalo 0779 721 107:', msg);
          });
        } else {
          window.prompt('Copy nội dung đặt phòng gửi Zalo 0779 721 107:', msg);
        }
      });
    }

    update();
  };

  /* Lightweight Fullscreen Gallery Lightbox + Room Photo Switcher */
  window.initBanMayGallery = function () {
    // 1. Room main photo thumbnail switcher
    document.querySelectorAll('[data-room-gallery]').forEach((wrap) => {
      const mainImg = wrap.querySelector('[data-room-main]');
      const thumbs = Array.from(wrap.querySelectorAll('[data-room-thumb]'));
      if (!mainImg || !thumbs.length) return;
      thumbs.forEach((btn) => {
        btn.addEventListener('click', () => {
          const src = btn.getAttribute('data-src');
          const cap = btn.getAttribute('data-cap') || btn.querySelector('img')?.alt || '';
          if (src) {
            mainImg.src = src;
            mainImg.alt = cap;
            mainImg.setAttribute('data-caption', cap);
          }
          thumbs.forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
        });
      });
    });

    // 2. Gallery category tabs (if present)
    document.querySelectorAll('[data-gal-tabs]').forEach((tabBar) => {
      const targetSel = tabBar.getAttribute('data-gal-tabs');
      const grid = document.querySelector(targetSel);
      if (!grid) return;
      const btns = Array.from(tabBar.querySelectorAll('[data-cat]'));
      const items = Array.from(grid.querySelectorAll('[data-item-cat]'));
      btns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = btn.getAttribute('data-cat');
          btns.forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          items.forEach((el) => {
            const match = cat === 'all' || el.getAttribute('data-item-cat') === cat;
            el.style.display = match ? '' : 'none';
          });
        });
      });
    });

    // 3. Fullscreen Lightbox on any [data-lightbox] image
    if (document.getElementById('bm-lightbox')) return;
    const lb = document.createElement('div');
    lb.id = 'bm-lightbox';
    lb.innerHTML = `
      <style>
        #bm-lightbox { position:fixed; inset:0; z-index:9999; background:rgba(8,10,14,.94); backdrop-filter:blur(10px); display:none; align-items:center; justify-content:center; padding:24px; }
        #bm-lightbox.open { display:flex; }
        #bm-lightbox figure { margin:0; max-width:92vw; max-height:88vh; display:flex; flex-direction:column; align-items:center; gap:12px; }
        #bm-lightbox img { max-width:90vw; max-height:78vh; border-radius:12px; object-fit:contain; box-shadow:0 24px 70px rgba(0,0,0,.6); }
        #bm-lightbox figcaption { color:#EAE4DA; font-size:14px; text-align:center; max-width:680px; }
        #bm-lightbox .lb-btn { position:fixed; background:rgba(255,255,255,.12); color:#fff; border:1px solid rgba(255,255,255,.22); width:44px; height:44px; border-radius:99px; font-size:20px; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:.15s; }
        #bm-lightbox .lb-btn:hover { background:#E8A85A; color:#14100B; border-color:#E8A85A; }
        #bm-lightbox .lb-close { top:20px; right:20px; }
        #bm-lightbox .lb-prev { left:18px; top:50%; transform:translateY(-50%); }
        #bm-lightbox .lb-next { right:18px; top:50%; transform:translateY(-50%); }
        #bm-lightbox .lb-count { position:fixed; top:26px; left:24px; color:#C9BFA9; font-size:13px; font-weight:600; letter-spacing:.08em; }
        [data-lightbox] { cursor:zoom-in; }
      </style>
      <span class="lb-count"></span>
      <button type="button" class="lb-btn lb-close" aria-label="Đóng">✕</button>
      <button type="button" class="lb-btn lb-prev" aria-label="Ảnh trước">‹</button>
      <button type="button" class="lb-btn lb-next" aria-label="Ảnh tiếp">›</button>
      <figure><img src="" alt="" /><figcaption></figcaption></figure>
    `;
    document.body.appendChild(lb);

    let list = [];
    let idx = 0;
    const imgEl = lb.querySelector('img');
    const capEl = lb.querySelector('figcaption');
    const cntEl = lb.querySelector('.lb-count');

    function render() {
      const item = list[idx];
      if (!item) return;
      imgEl.src = item.src;
      imgEl.alt = item.cap;
      capEl.textContent = item.cap;
      cntEl.textContent = `${idx + 1} / ${list.length}`;
    }

    function openAt(group, clickedEl) {
      const selector = group ? `[data-lightbox="${group}"]` : '[data-lightbox]';
      const els = Array.from(document.querySelectorAll(selector)).filter((el) => el.offsetParent !== null);
      list = els.map((el) => ({
        src: el.getAttribute('data-full') || el.getAttribute('src') || el.querySelector('img')?.src || '',
        cap: el.getAttribute('data-caption') || el.getAttribute('alt') || el.querySelector('img')?.alt || '',
      })).filter((x) => x.src);
      idx = Math.max(0, els.indexOf(clickedEl));
      render();
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    function close() {
      lb.classList.remove('open');
      document.body.style.overflow = '';
    }

    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-lightbox]');
      if (!target) return;
      e.preventDefault();
      openAt(target.getAttribute('data-lightbox'), target);
    });

    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', () => { idx = (idx - 1 + list.length) % list.length; render(); });
    lb.querySelector('.lb-next').addEventListener('click', () => { idx = (idx + 1) % list.length; render(); });
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') { idx = (idx - 1 + list.length) % list.length; render(); }
      if (e.key === 'ArrowRight') { idx = (idx + 1) % list.length; render(); }
    });
  };
})();
