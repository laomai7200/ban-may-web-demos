/* Bản Mây – Hazy Gable Homestay & Coffee · V4 Exact Pricing & Booking Calculator */
(function () {
  const ROOMS = {
    master: {
      name: 'Phòng Master',
      base: 1000000,
      group4: 1000000,
      tet: 1100000,
      childMid: 500000,
      extraAdult3: 700000,
      maxAdults: 3,
      capNote: 'Chuẩn 2 NL + tối đa 1 bé <10t (NL thứ 3 ngủ ghế tình yêu +700k)',
    },
    room1: {
      name: 'Phòng số 1 (View săn mây)',
      base: 1000000,
      group4: 900000,
      tet: 1100000,
      childMid: 500000,
      maxAdults: 8,
      capNote: '2–8 khách · Nhóm >4 người lớn giảm còn 900k/khách',
    },
    room2: {
      name: 'Phòng số 2 (Gác rộng tiết kiệm)',
      base: 900000,
      group4: 850000,
      tet: 1000000,
      childMid: 450000,
      maxAdults: 8,
      capNote: '2–8 khách · Nhóm >4 người lớn giảm còn 850k/khách',
    },
  };

  function fmt(n) {
    return Math.round(n).toLocaleString('vi-VN') + 'đ';
  }

  function calcV4(opts) {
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
      const unitBase = tier === 'tet' ? r.tet : tier === 'holiday' ? Math.round(r.base * 1.1) : r.base;
      const baseCount = Math.min(adults, 2);
      perNightAdult = baseCount * unitBase;
      if (adults === 3) {
        const extra3 = tier === 'holiday' ? Math.round(r.extraAdult3 * 1.1) : r.extraAdult3;
        perNightAdult += extra3;
      }
      unitLabel = fmt(unitBase) + '/NL' + (adults === 3 ? ' (+700k NL thứ 3)' : '');
    } else {
      let unitBase = adults > 4 ? r.group4 : r.base;
      if (tier === 'tet') unitBase = r.tet;
      else if (tier === 'holiday') unitBase = Math.round(unitBase * 1.1);
      perNightAdult = adults * unitBase;
      unitLabel = fmt(unitBase) + '/NL';
    }

    // Q01: Solo surcharge on weekend/holiday/tet = +500,000đ/night
    const soloSurchargeNight = adults === 1 && tier !== 'weekday' ? 500000 : 0;

    // Children 3-<12t
    const kidsNight = kidsMid * r.childMid;

    // Q02: No meal / no cafe deduction = -250,000đ / paying adult per night
    const mealDeductNight = noMeal ? adults * 250000 : 0;

    const subTotal = Math.max(0, (perNightAdult + soloSurchargeNight + kidsNight - mealDeductNight) * nights);

    // Q03: >=2 nights discount 10% on weekday/weekend (NOT Tet)
    const multiNightDiscount = nights >= 2 && (tier === 'weekday' || tier === 'weekend') ? Math.round(subTotal * 0.1) : 0;
    const total = Math.max(0, subTotal - multiNightDiscount);

    // Deposit: 500k/room, or 30% if >=4 guests
    const totalGuests = adults + kidsMid;
    const deposit = totalGuests >= 4 ? Math.round(total * 0.3) : 500000;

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

  window.initBanMayBooking = function (rootId) {
    const root = document.getElementById(rootId);
    if (!root) return;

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
      }

      const res = calcV4({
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

      const lines = [];
      lines.push(`${res.roomName} · ${res.adults} NL${res.kidsMid ? ` + ${res.kidsMid} bé (3–11t)` : ''}${res.kidsFree ? ` + ${res.kidsFree} bé <3t (miễn phí)` : ''} · ${res.nights} đêm`);
      if (res.soloSurcharge > 0) lines.push(`+ Phụ thu phòng đơn đi 1 mình (T7/Lễ/Tết): +${fmt(res.soloSurcharge)}`);
      if (res.mealDeduct > 0) lines.push(`− Không dùng gói ăn uống/cafe: −${fmt(res.mealDeduct)}`);
      if (res.multiNightDiscount > 0) lines.push(`− Ưu đãi ở từ 2 đêm (−10%): −${fmt(res.multiNightDiscount)}`);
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
        const phone = getVal('[data-bm="guestPhone"]') || '';
        const tierMap = { weekday: 'Ngày thường', weekend: 'Cuối tuần', holiday: 'Dịp Lễ (+10%)', tet: 'Tết Âm lịch' };
        const msg = [
          '=== ĐẶT PHÒNG BẢN MÂY – HAZY GABLE ===',
          `• Khách: ${guestName}${phone ? ' — ' + phone : ''}`,
          `• Hạng phòng: ${r.roomName}`,
          `• Ngày nhận dự kiến: ${checkin} (${r.nights} đêm · ${tierMap[r.tier]})`,
          `• Số khách: ${r.adults} người lớn${r.kidsMid ? `, ${r.kidsMid} bé (3–11t)` : ''}${r.kidsFree ? `, ${r.kidsFree} bé <3t` : ''}`,
          `• Gói dịch vụ: ${r.noMeal ? 'Chỉ lưu trú (trừ 250k/khách — không BBQ, không ăn sáng, không cafe)' : 'Trọn gói (Phòng + BBQ tối + Ăn sáng mì tôm trứng + 1 thức uống sáng + Đậu xe miễn phí)'}`,
          `• Tạm tính tổng: ${fmt(r.total)} · Cọc giữ phòng: ${fmt(r.deposit)}`,
          '→ Nhờ Bé Mây kiểm tra lịch trống giúp mình nhé!',
        ].join('\n');

        const doneToast = () => {
          const old = copyBtn.textContent;
          copyBtn.textContent = '✓ Đã copy! Dán gửi Zalo 0779 721 107';
          setTimeout(() => { copyBtn.textContent = old; }, 2800);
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
})();
