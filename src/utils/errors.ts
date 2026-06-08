import { Response } from 'express';

type DatabaseError = Error & {
  code?: string;
  sqlMessage?: string;
  message: string;
};

export type FieldErrors = Record<string, string>;

export function mapDatabaseError(error: unknown): { status: number; message: string; fieldErrors?: FieldErrors } {
  const databaseError = error as DatabaseError;
  const rawMessage = databaseError.sqlMessage || databaseError.message || '';

  if (databaseError.code === 'ER_DATA_TOO_LONG' || rawMessage.includes('Data too long')) {
    if (rawMessage.includes('short_description')) {
      return {
        status: 400,
        message: 'La descripcion corta es demasiado larga. Usa un resumen mas breve.',
        fieldErrors: { short_description: 'La descripcion corta es demasiado larga.' }
      };
    }

    return { status: 400, message: 'Uno de los campos supera el largo permitido.' };
  }

  if (databaseError.code === 'ER_BAD_FIELD_ERROR' || rawMessage.includes('Unknown column')) {
    return { status: 500, message: 'Falta actualizar la base de datos. Revisa las migraciones.' };
  }

  if (databaseError.code === 'ER_NO_SUCH_TABLE' || rawMessage.includes("doesn't exist")) {
    return { status: 500, message: 'Falta ejecutar una migracion en la base de datos.' };
  }

  if (databaseError.code === 'ER_DUP_ENTRY' || rawMessage.includes('Duplicate entry')) {
    return { status: 409, message: 'Ya existe un registro con ese nombre o slug.' };
  }

  if (databaseError.code === 'ER_NO_REFERENCED_ROW_2' || rawMessage.toLowerCase().includes('foreign key')) {
    return {
      status: 400,
      message: 'La categoria seleccionada no existe o fue eliminada.',
      fieldErrors: { category_id: 'La categoria seleccionada no existe o fue eliminada.' }
    };
  }

  if (databaseError.code === 'ER_ROW_IS_REFERENCED_2') {
    return { status: 409, message: 'No se puede eliminar este registro porque tiene elementos asociados.' };
  }

  return { status: 500, message: 'Error interno del servidor' };
}

export function sendDatabaseError(res: Response, error: unknown) {
  const mapped = mapDatabaseError(error);
  return res.status(mapped.status).json({
    message: mapped.message,
    ...(mapped.fieldErrors ? { fieldErrors: mapped.fieldErrors } : {})
  });
}
