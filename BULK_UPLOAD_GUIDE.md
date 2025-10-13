# 📊 Caricamento Massivo Ingredienti - Guida Completa

## ✅ Funzionalità Implementata

La sezione **Ingredienti** ora supporta il **caricamento massivo** tramite file Excel, permettendo di aggiungere decine o centinaia di ingredienti in pochi secondi.

---

## 🚀 Come Utilizzare il Caricamento Massivo

### Passo 1: Accedi alla Sezione Ingredienti
1. Effettua il login
2. Vai su **Ingredienti** dalla sidebar
3. Clicca sul pulsante **"Caricamento Massivo"** (verde, in alto a destra)

### Passo 2: Scarica il Template Excel
1. Nel modal che si apre, clicca su **"Scarica Template"**
2. Il file `template_ingredienti.xlsx` verrà scaricato automaticamente
3. Apri il file con Excel, Google Sheets o LibreOffice

### Passo 3: Compila il File Excel
Il template contiene già alcuni esempi. Compila le seguenti colonne:

#### Colonne Obbligatorie ✅
- **nome**: Nome dell'ingrediente (es. "Farina 00", "Pomodoro San Marzano")
- **prezzo**: Prezzo per unità (es. 1.50, 3.20)
- **unita**: Unità di misura (kg, g, L, ml, pz)

#### Colonne Opzionali ⚙️
- **quantita**: Quantità in stock (es. 25.0, 10.5) - Default: 0 se non specificato
- **fornitore**: Nome del fornitore (es. "Mulino Bianco")
- **data_acquisto**: Data ultimo acquisto (formato: YYYY-MM-DD, es. "2024-01-15")

### Passo 4: Carica il File
1. Clicca su **"Clicca per selezionare un file"** o trascina il file
2. Seleziona il tuo file Excel compilato
3. Clicca su **"Carica Ingredienti"**
4. Attendi il completamento

### Passo 5: Verifica il Risultato
Il sistema mostrerà un riepilogo:
- ✅ **Ingredienti creati**: Numero di ingredienti aggiunti con successo
- ⚠️ **Righe saltate**: Righe con errori o campi mancanti
- ❌ **Errori**: Lista dettagliata degli errori riscontrati

---

## 📋 Esempio File Excel

```
| nome                    | prezzo | unita | quantita | fornitore         | data_acquisto |
|-------------------------|--------|-------|----------|-------------------|---------------|
| Farina 00               | 1.50   | kg    | 25.0     | Mulino Bianco     | 2024-01-15    |
| Pomodoro San Marzano    | 3.20   | kg    | 10.0     | Ortolano Mario    | 2024-01-20    |
| Mozzarella di Bufala    | 12.00  | kg    | 5.0      | Caseificio Del Sole| 2024-01-22   |
| Olio Extra Vergine      | 8.50   | L     | 10.0     | Oleificio Toscano | 2024-01-10    |
| Sale Marino             | 2.00   | kg    | 5.0      | Sale di Sicilia   | 2024-01-15    |
```

---

## ⚙️ Unità di Misura Supportate

- **kg** - Chilogrammi
- **g** - Grammi
- **L** - Litri
- **ml** - Millilitri
- **pz** - Pezzi

---

## ⚠️ Gestione Errori

Il sistema è intelligente e gestisce automaticamente diversi scenari:

### Righe Saltate ✓
- Righe vuote vengono automaticamente saltate
- Righe con dati mancanti obbligatori vengono segnalate

### Validazione Dati ✓
- Verifica che prezzo e quantità siano numeri validi
- Controlla la presenza di tutte le colonne obbligatorie
- Converte automaticamente le date in formato corretto

### Feedback Dettagliato ✓
- Mostra esattamente quali righe hanno errori
- Indica il tipo di errore per ogni riga problematica
- Permette di correggere e ricaricare solo le righe errate

---

## 🎯 Vantaggi del Caricamento Massivo

- ⚡ **Velocità**: Carica centinaia di ingredienti in secondi
- 📊 **Efficienza**: Nessun inserimento manuale ripetitivo
- ✅ **Affidabilità**: Validazione automatica dei dati
- 🔄 **Flessibilità**: Aggiorna facilmente usando Excel
- 📈 **Scalabilità**: Ideale per grandi inventari

---

## 🧪 Test Effettuati

✅ **Download template**: Funzionante
✅ **Upload file Excel**: Successo
✅ **Creazione ingredienti**: 4/4 creati correttamente
✅ **Validazione dati**: Errori identificati correttamente
✅ **Gestione colonne opzionali**: Funzionante
✅ **Formato date**: Conversione automatica OK

---

## 🛠️ File Tecnici

**Backend:**
- `/app/backend/server.py` - Endpoint:
  - `POST /api/ingredients/bulk-upload` - Carica file Excel
  - `GET /api/ingredients/template` - Scarica template

**Frontend:**
- `/app/frontend/src/pages/Ingredients.js` - Interfaccia upload

**Librerie:**
- `pandas` - Parsing Excel
- `openpyxl` - Lettura file .xlsx

---

## 💡 Suggerimenti

1. **Usa il template fornito** - Contiene già il formato corretto
2. **Non modificare i nomi delle colonne** - Il sistema cerca nomi specifici
3. **Salva in formato .xlsx** - Preferibile rispetto a .xls
4. **Controlla i decimali** - Usa il punto (.) non la virgola (,)
5. **Verifica le unità** - Devono essere tra quelle supportate

---

## 🎉 Funzionalità Completa e Testata!

Il caricamento massivo degli ingredienti è completamente funzionante e pronto all'uso per semplificare la gestione del tuo inventario.
