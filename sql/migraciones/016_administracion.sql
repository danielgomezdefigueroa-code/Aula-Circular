-- Amplía las categorías existentes sin sustituir sus referencias ni ámbito.
ALTER TABLE categoria ADD COLUMN codigo text;
UPDATE categoria SET codigo = 'CAT-' || id;
ALTER TABLE categoria ALTER COLUMN codigo SET NOT NULL;
ALTER TABLE categoria ADD CONSTRAINT categoria_codigo_unique UNIQUE(codigo);
CREATE TABLE evento_administracion (
 id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id integer NOT NULL REFERENCES usuario(id),
 entidad text NOT NULL,
 entidad_id integer NOT NULL,
 antes jsonb NOT NULL,
 despues jsonb NOT NULL,
 creada_en timestamptz NOT NULL DEFAULT now()
);

-- Clave interna estable: el nombre y el código visibles se pueden editar.
ALTER TABLE categoria ADD COLUMN predeterminada_para text UNIQUE;
UPDATE categoria SET predeterminada_para = CASE nombre
 WHEN 'Material físico' THEN 'fisico'
 WHEN 'Material digital' THEN 'digital'
 WHEN 'Enlaces educativos' THEN 'enlace'
 WHEN 'Libros de estudiantes' THEN 'alumno' END;
CREATE OR REPLACE FUNCTION validar_categoria_recurso()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    nombre_predeterminado text;
    categoria_activa boolean;
    categoria_ambito text;
BEGIN
    -- Compatibilidad con las altas existentes de anuncios.
    IF TG_OP = 'INSERT' AND NEW.categoria_id IS NULL THEN
        nombre_predeterminado := CASE
            WHEN NEW.origen = 'alumno'
                THEN 'alumno'
            WHEN NEW.tipo = 'fisico'
                THEN 'fisico'
            WHEN NEW.tipo = 'digital'
                THEN 'digital'
            ELSE 'enlace'
        END;

        SELECT id INTO NEW.categoria_id
        FROM categoria
        WHERE predeterminada_para = nombre_predeterminado;
    END IF;

    SELECT activo, ambito
    INTO categoria_activa, categoria_ambito
    FROM categoria
    WHERE id = NEW.categoria_id
    FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'CATEGORIA_INVALIDA'
            USING ERRCODE = '23514';
    END IF;

    IF (NEW.origen = 'alumno'
        AND categoria_ambito <> 'libros')
      OR (NEW.origen = 'centro'
        AND categoria_ambito <> 'biblioteca')
    THEN
        RAISE EXCEPTION 'CATEGORIA_INCOMPATIBLE'
            USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NOT categoria_activa THEN
            RAISE EXCEPTION 'CATEGORIA_INACTIVA'
                USING ERRCODE = '23514';
        END IF;
    ELSE
        IF (
            NEW.categoria_id IS DISTINCT FROM OLD.categoria_id
            OR NEW.tipo IS DISTINCT FROM OLD.tipo
            OR NEW.origen IS DISTINCT FROM OLD.origen
        ) AND NOT categoria_activa THEN
            RAISE EXCEPTION 'CATEGORIA_INACTIVA'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;
