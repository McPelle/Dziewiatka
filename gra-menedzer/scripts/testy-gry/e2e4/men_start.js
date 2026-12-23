module.exports = async (T, log, poziom = /Ekstraklasa/) => {
  const { p, zrzut, klik } = T;
  await p.goto('http://localhost:8765/', { waitUntil: 'load', timeout: 120000 });
  await p.getByText('Nowa kariera').first().waitFor({ timeout: 90000 });
  await zrzut('M menu'); await klik('Nowa kariera'); await p.waitForTimeout(1500); await zrzut('M nowa kariera');
  await klik(poziom); await p.waitForTimeout(1500); await p.getByText('Wybierz ›').first().waitFor({ timeout: 60000 }); await zrzut('M lista klubów');
  await p.getByText('Wybierz ›').nth(3).click(); await p.getByText(/^Skład$/).first().waitFor({ timeout: 90000 }); await p.waitForTimeout(1500);
  return true;
};
