-- ============================================================
-- RUGBY MANAGER PRO — Schema Supabase
-- Esegui questo file nel SQL Editor di Supabase
-- ============================================================

-- Abilita le estensioni necessarie
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ENUM TYPES
-- ============================================================

CREATE TYPE ruolo_utente AS ENUM ('ADMIN', 'ALLENATORE', 'GIOCATORE', 'GENITORE');
CREATE TYPE stato_presenza AS ENUM ('PRESENTE', 'ASSENTE', 'GIUSTIFICATO', 'INFORTUNATO');
CREATE TYPE tipo_convocazione AS ENUM ('TITOLARE', 'RISERVA');
CREATE TYPE stato_conferma AS ENUM ('PENDING', 'OK', 'NO', 'INFORTUNATO');
CREATE TYPE tipo_evento AS ENUM ('META', 'TRASFORMAZIONE', 'CALCIO_PIAZZATO', 'DROP', 'GIALLO', 'ROSSO');
CREATE TYPE casa_fuori AS ENUM ('CASA', 'TRASFERTA');

-- ============================================================
-- TABELLA PROFILI UTENTE
-- Estende auth.users di Supabase
-- ============================================================

CREATE TABLE profili (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  ruolo        ruolo_utente NOT NULL DEFAULT 'GIOCATORE',
  nome         TEXT,
  cognome      TEXT,
  telefono     TEXT,
  avatar_url   TEXT,
  creato_il    TIMESTAMPTZ DEFAULT NOW(),
  aggiornato_il TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABELLA GIOCATORI
-- ============================================================

CREATE TABLE giocatori (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome            TEXT NOT NULL,
  cognome         TEXT NOT NULL,
  ruolo           TEXT,                        -- es. Pilone, Tallonatore, Mediano...
  numero_maglia   INT,
  foto_url        TEXT,
  telefono        TEXT,
  email           TEXT UNIQUE,
  data_nascita    DATE,
  note_mediche    TEXT,
  attivo          BOOLEAN DEFAULT TRUE,
  user_id         UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  creato_il       TIMESTAMPTZ DEFAULT NOW(),
  aggiornato_il   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABELLA GENITORE → FIGLIO (per ruolo GENITORE)
-- ============================================================

CREATE TABLE genitore_figlio (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  genitore_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  giocatore_id  UUID NOT NULL REFERENCES giocatori(id) ON DELETE CASCADE,
  UNIQUE (genitore_id, giocatore_id)
);

-- ============================================================
-- TABELLA ALLENAMENTI
-- ============================================================

CREATE TABLE allenamenti (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  data        DATE NOT NULL,
  ora         TIME NOT NULL,
  luogo       TEXT NOT NULL DEFAULT 'Campo Principale',
  note        TEXT,
  creato_da   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  creato_il   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABELLA PRESENZE ALLENAMENTO
-- ============================================================

CREATE TABLE presenze_allenamento (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  allenamento_id  UUID NOT NULL REFERENCES allenamenti(id) ON DELETE CASCADE,
  giocatore_id    UUID NOT NULL REFERENCES giocatori(id) ON DELETE CASCADE,
  stato           stato_presenza NOT NULL DEFAULT 'ASSENTE',
  aggiornato_il   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (allenamento_id, giocatore_id)
);

-- ============================================================
-- TABELLA PARTITE
-- ============================================================

CREATE TABLE partite (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  data            DATE NOT NULL,
  ora_ritrovo     TIME,
  avversario      TEXT NOT NULL,
  casa_fuori      casa_fuori NOT NULL DEFAULT 'CASA',
  luogo           TEXT,
  risultato_noi   INT,
  risultato_loro  INT,
  note            TEXT,
  creato_da       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  creato_il       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABELLA CONVOCAZIONI
-- ============================================================

CREATE TABLE convocazioni (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partita_id          UUID NOT NULL REFERENCES partite(id) ON DELETE CASCADE,
  giocatore_id        UUID NOT NULL REFERENCES giocatori(id) ON DELETE CASCADE,
  ruolo_convocazione  tipo_convocazione NOT NULL DEFAULT 'RISERVA',
  conferma            stato_conferma NOT NULL DEFAULT 'PENDING',
  aggiornato_il       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (partita_id, giocatore_id)
);

-- ============================================================
-- TABELLA EVENTI PARTITA (tabellino live)
-- ============================================================

CREATE TABLE eventi_partita (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partita_id  UUID NOT NULL REFERENCES partite(id) ON DELETE CASCADE,
  giocatore_id UUID REFERENCES giocatori(id) ON DELETE SET NULL,
  tipo_evento tipo_evento NOT NULL,
  minuto      INT,
  note        TEXT,
  creato_il   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABELLA COMUNICAZIONI
-- ============================================================

CREATE TABLE comunicazioni (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  titolo      TEXT NOT NULL,
  testo       TEXT NOT NULL,
  data        TIMESTAMPTZ DEFAULT NOW(),
  autore_id   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  visibile_a  ruolo_utente[] DEFAULT ARRAY['ADMIN','ALLENATORE','GIOCATORE','GENITORE']::ruolo_utente[]
);

-- ============================================================
-- VIEWS UTILI
-- ============================================================

-- Vista statistiche giocatore (mete, cartellini, presenze)
CREATE VIEW statistiche_giocatori AS
SELECT
  g.id,
  g.nome,
  g.cognome,
  g.ruolo,
  g.numero_maglia,
  g.foto_url,
  COUNT(DISTINCT pa.id) FILTER (WHERE pa.stato = 'PRESENTE') AS presenze_allenamento,
  COUNT(DISTINCT c.id)  FILTER (WHERE c.conferma = 'OK')     AS partite_giocate,
  COUNT(ep.id)          FILTER (WHERE ep.tipo_evento = 'META')             AS mete,
  COUNT(ep.id)          FILTER (WHERE ep.tipo_evento = 'TRASFORMAZIONE')   AS trasformazioni,
  COUNT(ep.id)          FILTER (WHERE ep.tipo_evento = 'CALCIO_PIAZZATO')  AS calci_piazzati,
  COUNT(ep.id)          FILTER (WHERE ep.tipo_evento = 'DROP')             AS drop_goal,
  COUNT(ep.id)          FILTER (WHERE ep.tipo_evento = 'GIALLO')           AS cartellini_gialli,
  COUNT(ep.id)          FILTER (WHERE ep.tipo_evento = 'ROSSO')            AS cartellini_rossi,
  -- Punti totali (meta=5, trasf=2, piazzato=3, drop=3)
  (COUNT(ep.id) FILTER (WHERE ep.tipo_evento = 'META') * 5 +
   COUNT(ep.id) FILTER (WHERE ep.tipo_evento = 'TRASFORMAZIONE') * 2 +
   COUNT(ep.id) FILTER (WHERE ep.tipo_evento = 'CALCIO_PIAZZATO') * 3 +
   COUNT(ep.id) FILTER (WHERE ep.tipo_evento = 'DROP') * 3) AS punti_totali
FROM giocatori g
LEFT JOIN presenze_allenamento pa ON pa.giocatore_id = g.id
LEFT JOIN convocazioni c ON c.giocatore_id = g.id
LEFT JOIN eventi_partita ep ON ep.giocatore_id = g.id
WHERE g.attivo = TRUE
GROUP BY g.id, g.nome, g.cognome, g.ruolo, g.numero_maglia, g.foto_url;

-- ============================================================
-- FUNZIONI HELPER
-- ============================================================

-- Funzione: ottieni ruolo dell'utente corrente
CREATE OR REPLACE FUNCTION get_ruolo_utente()
RETURNS ruolo_utente
LANGUAGE sql STABLE
AS $$
  SELECT ruolo FROM profili WHERE id = auth.uid();
$$;

-- Funzione: è admin o allenatore?
CREATE OR REPLACE FUNCTION is_staff()
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT get_ruolo_utente() IN ('ADMIN', 'ALLENATORE');
$$;

-- Trigger: aggiorna automaticamente aggiornato_il
CREATE OR REPLACE FUNCTION update_aggiornato_il()
RETURNS TRIGGER AS $$
BEGIN
  NEW.aggiornato_il = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_giocatori_updated
  BEFORE UPDATE ON giocatori
  FOR EACH ROW EXECUTE FUNCTION update_aggiornato_il();

CREATE TRIGGER trg_presenze_updated
  BEFORE UPDATE ON presenze_allenamento
  FOR EACH ROW EXECUTE FUNCTION update_aggiornato_il();

CREATE TRIGGER trg_convocazioni_updated
  BEFORE UPDATE ON convocazioni
  FOR EACH ROW EXECUTE FUNCTION update_aggiornato_il();

-- Trigger: crea profilo automatico al signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profili (id, nome, cognome)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', ''),
    COALESCE(NEW.raw_user_meta_data->>'cognome', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Abilita RLS su tutte le tabelle
ALTER TABLE profili              ENABLE ROW LEVEL SECURITY;
ALTER TABLE giocatori            ENABLE ROW LEVEL SECURITY;
ALTER TABLE genitore_figlio      ENABLE ROW LEVEL SECURITY;
ALTER TABLE allenamenti          ENABLE ROW LEVEL SECURITY;
ALTER TABLE presenze_allenamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE partite              ENABLE ROW LEVEL SECURITY;
ALTER TABLE convocazioni         ENABLE ROW LEVEL SECURITY;
ALTER TABLE eventi_partita       ENABLE ROW LEVEL SECURITY;
ALTER TABLE comunicazioni        ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------
-- PROFILI
-- ------------------------------------------------------------
CREATE POLICY "Ogni utente vede il proprio profilo"
  ON profili FOR SELECT USING (id = auth.uid());

CREATE POLICY "Admin vede tutti i profili"
  ON profili FOR SELECT USING (get_ruolo_utente() = 'ADMIN');

CREATE POLICY "Utente aggiorna solo il proprio profilo"
  ON profili FOR UPDATE USING (id = auth.uid());

-- ------------------------------------------------------------
-- GIOCATORI
-- ------------------------------------------------------------
CREATE POLICY "Staff vede tutti i giocatori"
  ON giocatori FOR SELECT USING (is_staff());

CREATE POLICY "Giocatore vede se stesso"
  ON giocatori FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Genitore vede il figlio"
  ON giocatori FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM genitore_figlio gf
      WHERE gf.genitore_id = auth.uid() AND gf.giocatore_id = giocatori.id
    )
  );

CREATE POLICY "Solo staff inserisce giocatori"
  ON giocatori FOR INSERT WITH CHECK (is_staff());

CREATE POLICY "Solo staff modifica giocatori"
  ON giocatori FOR UPDATE USING (is_staff());

CREATE POLICY "Solo admin elimina giocatori"
  ON giocatori FOR DELETE USING (get_ruolo_utente() = 'ADMIN');

-- ------------------------------------------------------------
-- ALLENAMENTI
-- ------------------------------------------------------------
CREATE POLICY "Staff gestisce allenamenti"
  ON allenamenti FOR ALL USING (is_staff());

CREATE POLICY "Giocatori/Genitori vedono allenamenti"
  ON allenamenti FOR SELECT USING (auth.uid() IS NOT NULL);

-- ------------------------------------------------------------
-- PRESENZE ALLENAMENTO
-- ------------------------------------------------------------
CREATE POLICY "Staff gestisce presenze"
  ON presenze_allenamento FOR ALL USING (is_staff());

CREATE POLICY "Giocatore vede proprie presenze"
  ON presenze_allenamento FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM giocatori g
      WHERE g.id = presenze_allenamento.giocatore_id AND g.user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- PARTITE
-- ------------------------------------------------------------
CREATE POLICY "Staff gestisce partite"
  ON partite FOR ALL USING (is_staff());

CREATE POLICY "Tutti vedono le partite"
  ON partite FOR SELECT USING (auth.uid() IS NOT NULL);

-- ------------------------------------------------------------
-- CONVOCAZIONI
-- ------------------------------------------------------------
CREATE POLICY "Staff gestisce convocazioni"
  ON convocazioni FOR ALL USING (is_staff());

CREATE POLICY "Giocatore vede e conferma propria convocazione"
  ON convocazioni FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM giocatori g
      WHERE g.id = convocazioni.giocatore_id AND g.user_id = auth.uid()
    )
  );

CREATE POLICY "Giocatore aggiorna propria conferma"
  ON convocazioni FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM giocatori g
      WHERE g.id = convocazioni.giocatore_id AND g.user_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- EVENTI PARTITA
-- ------------------------------------------------------------
CREATE POLICY "Staff gestisce eventi partita"
  ON eventi_partita FOR ALL USING (is_staff());

CREATE POLICY "Tutti vedono eventi partita"
  ON eventi_partita FOR SELECT USING (auth.uid() IS NOT NULL);

-- ------------------------------------------------------------
-- COMUNICAZIONI
-- ------------------------------------------------------------
CREATE POLICY "Staff crea comunicazioni"
  ON comunicazioni FOR INSERT WITH CHECK (is_staff());

CREATE POLICY "Tutti vedono comunicazioni a loro destinate"
  ON comunicazioni FOR SELECT USING (
    auth.uid() IS NOT NULL AND
    get_ruolo_utente() = ANY(visibile_a)
  );

CREATE POLICY "Staff aggiorna proprie comunicazioni"
  ON comunicazioni FOR UPDATE USING (autore_id = auth.uid() OR get_ruolo_utente() = 'ADMIN');

-- ============================================================
-- STORAGE BUCKET per foto giocatori
-- (da eseguire dopo aver creato il bucket "foto-giocatori" in Storage)
-- ============================================================

-- Nel pannello Storage → New Bucket → nome: "foto-giocatori" → Public: true
-- Poi esegui:

INSERT INTO storage.buckets (id, name, public)
VALUES ('foto-giocatori', 'foto-giocatori', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Staff carica foto"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'foto-giocatori' AND is_staff()
  );

CREATE POLICY "Tutti vedono le foto"
  ON storage.objects FOR SELECT USING (bucket_id = 'foto-giocatori');

CREATE POLICY "Staff elimina foto"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'foto-giocatori' AND is_staff()
  );

-- ============================================================
-- DATI DI ESEMPIO (opzionale — commentato per produzione)
-- ============================================================

/*
-- Inserisci un allenatore di test (dopo aver creato l'utente in Auth)
-- UPDATE profili SET ruolo = 'ALLENATORE' WHERE id = 'UUID_UTENTE';

INSERT INTO giocatori (nome, cognome, ruolo, numero_maglia, email, attivo) VALUES
  ('Marco', 'Rossi',    'Tallonatore',    2,  'marco.rossi@test.it',    true),
  ('Luca',  'Bianchi',  'Pilone destro',  3,  'luca.bianchi@test.it',   true),
  ('Paolo', 'Verdi',    'Mediano mischia', 9, 'paolo.verdi@test.it',    true),
  ('Fabio', 'Neri',     'Apertura',       10, 'fabio.neri@test.it',     true),
  ('Carlo', 'Ferrari',  'Ala',            11, 'carlo.ferrari@test.it',  true);
*/
