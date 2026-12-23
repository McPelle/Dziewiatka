exports.nakladki = async (T) => {
  const { p } = T;
  for (let i = 0; i < 6; i++) {
    const s = p.getByText(/^Pomiń samouczek$/).first(); if (await s.isVisible().catch(() => false)) { await s.click().catch(() => {}); await p.waitForTimeout(400); continue; }
    const konf = p.getByText(/^Odmów dalszych odpowiedzi/).first(); if (await konf.isVisible().catch(() => false)) { await konf.click().catch(() => {}); await p.waitForTimeout(400); continue; }
    const n = p.getByText(/^(Zamknij|Rozumiem|OK|✕|Super!|Dziękuję|Jasne)$/).last(); if (await n.isVisible().catch(() => false)) { await n.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400); continue; }
    const zb = p.getByLabel(/^Zamknij(: |$)/).last(); if (await zb.isVisible().catch(() => false)) { await zb.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400); continue; }
    return;
  }
};
