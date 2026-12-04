"""Cola SMTP del piloto. No se ejecuta ni envía hasta configurar credenciales y --send.
Un envío aceptado por SMTP no garantiza lectura ni entrega final. Reintento al menos una vez.
"""
import os, sqlite3, json, smtplib, ssl, argparse
from email.message import EmailMessage
from pathlib import Path
from datetime import datetime, timezone, timedelta
TO='fincasanpedroglamping@gmail.com'
CC='tripstravelecuador@gmail.com'
p=argparse.ArgumentParser();p.add_argument('--send',action='store_true');args=p.parse_args()
if not args.send: raise SystemExit('No se envió nada. Configura SMTP y ejecuta con --send.')
required=['FSP_SMTP_HOST','FSP_SMTP_USER','FSP_SMTP_PASSWORD','FSP_SMTP_FROM']
if any(not os.environ.get(k) for k in required): raise SystemExit('Falta configuración SMTP; la cola permanece pendiente.')
file=os.environ.get('FSP_DB_PATH',str(Path(__file__).parent/'data'/'reservas.sqlite'))
db=sqlite3.connect(file,timeout=5);db.row_factory=sqlite3.Row
now=lambda:datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z')
# Recuperar trabajos cuyo proceso dejó de responder hace más de 10 minutos.
cutoff=(datetime.now(timezone.utc)-timedelta(minutes=10)).isoformat(timespec='milliseconds').replace('+00:00','Z')
db.execute("UPDATE outbox SET status='pending' WHERE status='processing' AND sent_at < ?",(cutoff,));db.commit()
for _ in range(30):
 db.execute('BEGIN IMMEDIATE')
 row=db.execute("SELECT * FROM outbox WHERE status IN ('pending','failed') AND attempts < 5 ORDER BY created_at LIMIT 1").fetchone()
 if not row:db.commit();break
 db.execute("UPDATE outbox SET status='processing',attempts=attempts+1,sent_at=? WHERE id=?",(now(),row['id']));db.commit()
 try:
  request=db.execute('SELECT r.id,r.status,q.payload,q.result FROM requests r JOIN quotes q ON q.id=r.quote_id WHERE r.id=?',(row['request_id'],)).fetchone()
  s=json.loads(request['payload']);q=json.loads(request['result'])
  msg=EmailMessage();msg['From']=os.environ['FSP_SMTP_FROM'];msg['To']=TO;msg['Cc']=CC;msg['Subject']='Finca San Pedro: consulta para revisión '+request['id'];msg['Message-ID']='<'+row['id']+'@sanpedroglamping.local>'
  msg.set_content(f"Solicitud {request['id']}\nEstado actual: {request['status']}\nFechas: {s['in']} a {s['out']}\nPersonas: {s['adults']} de 13+, {s['children']} niños, {s['babies']} bebés\nHabitaciones: {', '.join(r['unitId'] for r in q['rooms'])}\nPlan: {q.get('planName','Plan 1')}\nTotal con IVA incluido: USD {q['total']/100:.0f}\nAnticipo {q['depositPercent']}%: USD {q['deposit']/100:.0f}\nSaldo: USD {(q['total']-q['deposit'])/100:.0f}\nPayPhone Personal: generar enlace o QR individual por el anticipo después de corroborar cupo.\nRevisar en la bandeja de administración configurada.\nNo es una confirmación ni un comprobante de pago.")
  with smtplib.SMTP(os.environ['FSP_SMTP_HOST'],int(os.environ.get('FSP_SMTP_PORT','587')),timeout=20) as smtp:
   smtp.starttls(context=ssl.create_default_context());smtp.login(os.environ['FSP_SMTP_USER'],os.environ['FSP_SMTP_PASSWORD'])
   refused=smtp.send_message(msg)
   if refused:raise RuntimeError('Uno o más destinatarios rechazados por SMTP')
  db.execute("UPDATE outbox SET status='sent',sent_at=?,last_error=NULL WHERE id=?",(now(),row['id']));db.commit()
 except Exception as error:
  # No registrar contraseñas ni respuestas SMTP que puedan revelar credenciales.
  db.execute("UPDATE outbox SET status='failed',last_error=? WHERE id=?",(type(error).__name__,row['id']));db.commit()
db.close()
