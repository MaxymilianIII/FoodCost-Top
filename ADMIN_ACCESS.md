# Accesso Amministratore

## Credenziali Admin

**Nome:** Massimo  
**Email:** massimo@admin.it  
**Password:** Tottigol/1

## Link di Accesso Diretto

Per accedere direttamente alla pagina amministratore, utilizzare il seguente link:

**🔗 `/admin-login`**

Questo link effettuerà automaticamente il login con le credenziali dell'amministratore Massimo e reindirizzerà alla pagina di amministrazione.

## Come funziona

1. Accedere all'URL: `[TUO_DOMINIO]/admin-login`
2. Il sistema effettuerà automaticamente il login con le credenziali di Massimo
3. Verrai reindirizzato alla pagina `/admin` dove potrai:
   - Visualizzare tutti gli utenti registrati
   - Vedere statistiche della piattaforma
   - Esportare email degli utenti
   - Gestire permessi amministrativi

## Gestione Manuale

Se preferisci effettuare il login manualmente:

1. Vai alla pagina principale
2. Clicca su "Accedi"
3. Inserisci:
   - Email: `massimo@admin.it`
   - Password: `Tottigol/1`
4. Una volta loggato, vedrai il link "Admin" nella barra laterale

## Note di Sicurezza

⚠️ **IMPORTANTE:** Questo accesso è riservato esclusivamente agli amministratori di sistema. Le credenziali devono essere mantenute riservate e sicure.

## Script Backend

Per ricreare o verificare l'utente admin, eseguire:

```bash
cd /app/backend
python create_admin.py
```

Questo script:
- Crea l'utente "Massimo" se non esiste
- Imposta il flag `is_admin=True`
- Verifica che le credenziali siano corrette
