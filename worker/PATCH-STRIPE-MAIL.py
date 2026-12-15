import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(old, new):
    global s
    n = s.count(old)
    assert n == 1, ('ANKER %d x: ' % n) + old[:90]
    s = s.replace(old, new)

# 1) Mail 2: kurze Zahlungsbox statt Rechnungsanhang/-link, wenn Stripe die Rechnung schon geschickt hat
rep("""  const inner = `
    <p style="margin:0 0 18px">Hallo ${esc(firstName(c.buyer_name))},</p>
    <p style="margin:0 0 22px">${esc(intro)}</p>""",
"""  const zahlBoxStripe = `
    <div style="border-left:3px solid #EFB92E;padding:12px 16px;margin:0 0 24px;background:#22262F">
      <div style="font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#EFB92E;margin-bottom:6px">Zahlung</div>
      <p style="margin:0;font-size:15px;color:#c9cbd0">Die Rechnung über ${esc(karteEurKurz(o.cents))} hast du in einer separaten Mail bekommen${o.faellig ? ' (fällig bis ' + esc(fmtDate(o.faellig)) + ')' : ''}. Dort findest du auch die Bankverbindung bzw. den Zahlungslink.</p>
    </div>`;
  const inner = `
    <p style="margin:0 0 18px">Hallo ${esc(firstName(c.buyer_name))},</p>
    <p style="margin:0 0 22px">${esc(intro)}</p>""")
rep("""    ${zahlBox}
    <p style="margin:0 0 22px;text-align:center">
      <a href="${esc(link)}\"""", """    ${o.stripeVersand ? zahlBoxStripe : zahlBox}
    <p style="margin:0 0 22px;text-align:center">
      <a href="${esc(link)}\"""")

# 2) karteNeu: Stripe-Rechnungsmail anstossen, kein PDF-Anhang
rep("""        const m = karteMailHtml(env, {
          rec, vorlage, zahlart, cents: rechnen.cents, faellig, zustimmung: !!body.zustimmung, hinweis: clean(body.hinweis, 300),
          link: zahlungslink, url: inv.hosted_invoice_url || '',
        });
        const anhang = [];
        if (inv.invoice_pdf) anhang.push(""",
"""        // Offene Rechnung (Überweisung / Lastschrift ohne Mandat): Stripe verschickt sie selbst im Stripe-Design
        let stripeVersand = false;
        if (body.stripe_mail === true && rechnungsart === 'ueberweisung' && inv.status === 'open') {
          const sv = await stripeCall(env, 'POST', `invoices/${inv.id}/send`, new URLSearchParams());
          stripeVersand = !!sv.ok;
          if (!sv.ok) mailFehler = 'Stripe konnte die Rechnungsmail nicht senden. Der Kunde bekommt sie stattdessen als PDF in deiner Mail.';
        }
        const m = karteMailHtml(env, {
          rec, vorlage, zahlart, cents: rechnen.cents, faellig, zustimmung: !!body.zustimmung, hinweis: clean(body.hinweis, 300),
          link: zahlungslink, url: inv.hosted_invoice_url || '', stripeVersand,
        });
        const anhang = [];
        if (inv.invoice_pdf && !stripeVersand) anhang.push(""")
open(dst, 'w', encoding='utf-8').write(s)
print('ok', len(s))
