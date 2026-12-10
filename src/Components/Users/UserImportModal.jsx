import React, { useId, useState } from 'react';
import { useTranslate, usePermissions, useNotify, useRefresh } from 'react-admin';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  IconButton,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  CircularProgress,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { getHasuraHeaders } from '../../Providers/authProvider';

const CSV_HEADER = 'firstname,lastname,email,phone,gender,birthday,address';
const CSV_SAMPLE = `${CSV_HEADER}
Carlos,Mendoza,carlos.mendoza@ejemplo.com,+573001234567,M,1996-08-20,"Calle 10 # 40-20, Apto 301"
Mariana,Duque,mariana.duque@ejemplo.com,+573109876543,F,1998-03-14,"Carrera 25 # 50-12"
Alejandro,Torres,alejandro.torres@ejemplo.com,+573155551122,M,2001-11-05,"Avenida El Poblado 15-30"`;

/**
 * RFC-4180 compliant CSV tokenizer supporting quoted fields with commas,
 * newlines inside quotes, and escaped double quotes ("").
 */
export const parseCSVRows = (csvText) => {
  if (typeof csvText !== 'string' || !csvText.trim()) return [];
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (char === '\r' || char === '\n') {
      if (char === '\r' && nextChar === '\n') {
        i += 1;
      }
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
};

export const parseCSV = (csvText, nutritionistId = null) => {
  const rows = parseCSVRows(csvText);
  if (rows.length <= 1) return [];

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const records = [];

  for (let i = 1; i < rows.length; i++) {
    const values = rows[i];
    if (values.length < 3) continue;

    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] !== undefined ? values[idx] : '';
    });

    const hasName = Boolean(row.firstname && row.lastname);
    const hasEmail = Boolean(row.email && row.email.includes('@'));

    const isMale = Boolean(
      row.gender &&
        ['M', 'MALE', 'MASCULINO', 'TRUE'].includes(row.gender.toUpperCase())
    );

    const isValid = hasName && hasEmail;

    let resolvedNutritionistId = null;
    if (nutritionistId !== null && nutritionistId !== undefined && nutritionistId !== '') {
      resolvedNutritionistId = Number(nutritionistId);
    } else if (
      row.nutritionist_id !== undefined &&
      row.nutritionist_id !== '' &&
      !Number.isNaN(Number(row.nutritionist_id))
    ) {
      resolvedNutritionistId = Number(row.nutritionist_id);
    }

    records.push({
      firstname: row.firstname,
      lastname: row.lastname,
      email: row.email,
      phone: row.phone || '0',
      gender: isMale,
      birthday: row.birthday ? row.birthday : null,
      address: row.address || 'Consulta Profesional',
      nutritionist_id: resolvedNutritionistId,
      isValid,
    });
  }

  return records;
};

export const UserImportModal = ({ open, onClose }) => {
  const translate = useTranslate();
  const { permissions } = usePermissions();
  const notify = useNotify();
  const refresh = useRefresh();
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const previewHeadingId = `${baseId}-preview`;

  const [parsedRows, setParsedRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isAdmin = permissions?.role === 'admin';
  const nutritionistId =
    !isAdmin && permissions?.nutritionistId ? Number(permissions.nutritionistId) : null;

  const handleDownloadTemplate = () => {
    const blob = new Blob([CSV_SAMPLE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'plantilla_pacientes_atelier.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const processFile = (file) => {
    if (!file) return;

    setFileName(file.name);
    setErrorMsg('');
    setSuccessMsg('');

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target?.result;
        if (typeof text === 'string') {
          const rows = parseCSV(text, nutritionistId);
          if (rows.length === 0) {
            setParsedRows([]);
            setErrorMsg(
              translate('import_csv.no_valid_rows', {
                _: 'El archivo no contiene filas de datos válidas.',
              })
            );
          } else {
            setParsedRows(rows);
          }
        }
      } catch (err) {
        console.error(err);
        setErrorMsg(
          translate('import_csv.read_error', {
            _: 'Error al leer el archivo CSV.',
          })
        );
      }
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    processFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleExecuteImport = async () => {
    const validRows = parsedRows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      setErrorMsg('No hay registros válidos para importar.');
      return;
    }

    setImporting(true);
    setErrorMsg('');

    try {
      const hasuraUri =
        process.env.REACT_APP_HASURA_GRAPHQL_URL ||
        'https://nutrition-app.hasura.app/v1/graphql';

      const objectsToInsert = validRows.map(({ isValid: _isValid, ...rest }) => rest);

      const response = await fetch(hasuraUri, {
        method: 'POST',
        headers: getHasuraHeaders({ includeContentType: true }),
        body: JSON.stringify({
          query: `
            mutation InsertBatchUsers($objects: [user_insert_input!]!) {
              insert_user(objects: $objects) {
                affected_rows
              }
            }
          `,
          variables: { objects: objectsToInsert },
        }),
      });

      const resData = await response.json();
      const affected = resData?.data?.insert_user?.affected_rows;

      if (affected) {
        setSuccessMsg(
          translate('import_csv.success', {
            count: affected,
            _: `¡Importación completada! Se registraron ${affected} pacientes.`,
          })
        );
        notify('import_csv.success', { type: 'success', messageArgs: { count: affected } });
        refresh();
        setTimeout(() => {
          handleClose();
        }, 1800);
      } else {
        throw new Error(resData?.errors?.[0]?.message || 'Error en la respuesta de Hasura');
      }
    } catch (err) {
      console.error('Import error:', err);
      setErrorMsg(
        translate('import_csv.error', {
          message: err.message,
          _: `Error al importar: ${err.message}`,
        })
      );
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    setParsedRows([]);
    setFileName('');
    setIsDragging(false);
    setErrorMsg('');
    setSuccessMsg('');
    onClose();
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      aria-labelledby={titleId}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            m: { xs: 1.5, sm: 3 },
            width: { xs: 'calc(100% - 24px)', sm: '100%' },
            maxHeight: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 48px)' },
            backgroundColor: '#fcf9f4',
            border: '1px solid rgba(3, 37, 23, 0.25)',
            borderTop: '5px solid #c29b38',
            borderRadius: 2,
            p: { xs: 0.5, sm: 2 },
            boxSizing: 'border-box',
            boxShadow: '0 25px 60px rgba(3, 37, 23, 0.25)',
          },
        },
      }}
    >
      <DialogTitle
        id={`${baseId}-header`}
        component="div"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1,
          px: { xs: 2, sm: 3 },
          pt: 2,
          pb: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <Box
            aria-hidden="true"
            sx={{
              width: 42,
              height: 42,
              flexShrink: 0,
              borderRadius: '50%',
              backgroundColor: 'rgba(194, 155, 56, 0.15)',
              border: '1px solid #c29b38',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UploadFileIcon sx={{ color: '#032517', fontSize: 22 }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              id={titleId}
              component="h2"
              variant="h6"
              sx={{
                fontFamily: "'EB Garamond', Georgia, serif",
                fontWeight: 700,
                color: '#032517',
                fontSize: { xs: '18px', sm: '20px' },
                lineHeight: 1.2,
                overflowWrap: 'anywhere',
              }}
            >
              {translate('import_csv.title', { _: 'Carga Masiva de Pacientes' })}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                lineHeight: 1.35,
                mt: 0.25,
                fontFamily: "'Inter', sans-serif",
                color: 'rgba(3, 37, 23, 0.65)',
                fontSize: '11.5px',
              }}
            >
              {translate('import_csv.subtitle', { _: 'Asignación Automática a su Consulta Profesional' })}
            </Typography>
          </Box>
        </Box>

        <IconButton
          type="button"
          onClick={handleClose}
          aria-label={translate('ra.action.close', { _: 'Cerrar' })}
          sx={{
            width: 36,
            height: 36,
            minWidth: 36,
            minHeight: 36,
            flexShrink: 0,
            color: 'rgba(3, 37, 23, 0.6)',
            '&:hover': { color: '#032517' },
          }}
        >
          <CloseIcon aria-hidden="true" fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: { xs: 2, sm: 3 }, pt: 2, pb: 1, overflowY: 'auto' }}>
        {errorMsg && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 1 }}>
            {errorMsg}
          </Alert>
        )}

        {successMsg && (
          <Alert role="status" severity="success" sx={{ mb: 2, borderRadius: 1 }}>
            {successMsg}
          </Alert>
        )}

        {/* Step guidance banner */}
        <Box
          sx={{
            backgroundColor: '#ffffff',
            border: '1px solid rgba(3, 37, 23, 0.12)',
            borderRadius: 1,
            p: 2,
            mb: 2.5,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="subtitle2"
              sx={{
                fontFamily: "'EB Garamond', Georgia, serif",
                fontWeight: 700,
                color: '#032517',
                fontSize: '16px',
                mb: 0.5,
              }}
            >
              {translate('import_csv.template_heading', { _: 'Plantilla Oficial Estandarizada' })}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontFamily: "'Inter', sans-serif",
                color: 'rgba(3, 37, 23, 0.75)',
                fontSize: '12.5px',
              }}
            >
              {translate('import_csv.template_headers_hint', {
                _: 'Utilice el formato con encabezados: firstname, lastname, email, phone, gender, birthday, address.',
              })}
            </Typography>
          </Box>

          <Button
            type="button"
            variant="outlined"
            size="small"
            onClick={handleDownloadTemplate}
            startIcon={<DownloadIcon aria-hidden="true" />}
            sx={{
              borderColor: '#c29b38',
              color: '#032517',
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: '12px',
              textTransform: 'none',
              flexShrink: 0,
              '&:hover': {
                borderColor: '#032517',
                backgroundColor: 'rgba(194, 155, 56, 0.1)',
              },
            }}
          >
            {translate('import_csv.download_template', { _: 'Descargar Plantilla CSV' })}
          </Button>
        </Box>

        {/* Uploader Dropzone */}
        <Box
          component="label"
          data-testid="csv-dropzone"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          sx={{
            position: 'relative',
            display: 'block',
            border: isDragging ? '2px dashed #032517' : '2px dashed rgba(194, 155, 56, 0.6)',
            borderRadius: 1.5,
            p: 3,
            textAlign: 'center',
            cursor: 'pointer',
            backgroundColor: isDragging ? 'rgba(194, 155, 56, 0.12)' : 'rgba(255, 255, 255, 0.6)',
            transition: 'border-color 0.2s, background-color 0.2s',
            mb: 2.5,
            '&:hover': {
              borderColor: '#032517',
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
            },
            '&:focus-within': {
              outline: '2px solid #1b3b2b',
              outlineOffset: '2px',
              borderColor: '#032517',
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
            },
            '& > input[type="file"]': {
              position: 'absolute',
              clipPath: 'inset(50%)',
              overflow: 'hidden',
              width: '1px',
              height: '1px',
              margin: '-1px',
              padding: 0,
              border: 0,
              whiteSpace: 'nowrap',
            },
          }}
        >
          <input type="file" accept=".csv" onChange={handleFileUpload} className="sr-only" />
          <UploadFileIcon aria-hidden="true" sx={{ fontSize: 40, color: '#c29b38', mb: 1 }} />
          <Typography
            variant="body1"
            sx={{
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              color: '#032517',
              fontSize: '14px',
            }}
          >
            {fileName || translate('import_csv.drop_file', { _: 'Haga clic para seleccionar o arrastre el archivo CSV aquí' })}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(3, 37, 23, 0.6)' }}>
            {translate('import_csv.supported_format', {
              _: 'Formato soportado: Archivos .csv delimitados por comas (RFC-4180)',
            })}
          </Typography>
        </Box>

        {/* Preview */}
        {parsedRows.length > 0 && (
          <Box sx={{ mb: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
              <Typography
                id={previewHeadingId}
                variant="caption"
                sx={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 700,
                  color: '#032517',
                  letterSpacing: '0.08em',
                }}
              >
                {translate('import_csv.preview_title', {
                  count: validCount,
                  _: `VISTA PREVIA (${validCount} de ${parsedRows.length} registros válidos)`,
                })}
              </Typography>
              <Chip
                size="small"
                label={
                  validCount === parsedRows.length
                    ? translate('import_csv.all_valid', { _: 'Todos Válidos' })
                    : `${parsedRows.length - validCount} ${translate('import_csv.errors_label', { _: 'Errores' })}`
                }
                color={validCount === parsedRows.length ? 'success' : 'warning'}
                sx={{ fontSize: '11px', height: 22 }}
              />
            </Box>

            {parsedRows.length > 10 && (
              <Alert severity="info" sx={{ mb: 1.5, py: 0.5, borderRadius: 1 }}>
                {translate('import_csv.preview_truncated', {
                  shown: 10,
                  total: parsedRows.length,
                  valid: validCount,
                  _: `Mostrando las primeras 10 filas de ${parsedRows.length} registros detectados (${validCount} válidos listos para importar).`,
                })}
              </Alert>
            )}

            <TableContainer
              component={Paper}
              role="region"
              tabIndex={0}
              aria-labelledby={previewHeadingId}
              className="vintage-table-container"
              sx={{
                maxHeight: 220,
                width: '100%',
                maxWidth: '100%',
                overflowX: 'auto',
                WebkitOverflowScrolling: 'touch',
                border: '1px solid rgba(3, 37, 23, 0.15)',
                boxShadow: 'none',
              }}
            >
              <Table
                size="small"
                stickyHeader
                sx={{
                  minWidth: 460,
                  '& th, & td': { whiteSpace: 'nowrap' },
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell scope="col" sx={{ fontWeight: 700, fontSize: '11px', backgroundColor: '#f5f0e6' }}>
                      {translate('import_csv.col_status', { _: 'Estado' })}
                    </TableCell>
                    <TableCell scope="col" sx={{ fontWeight: 700, fontSize: '11px', backgroundColor: '#f5f0e6' }}>
                      {translate('import_csv.col_firstname', { _: 'Nombre' })}
                    </TableCell>
                    <TableCell scope="col" sx={{ fontWeight: 700, fontSize: '11px', backgroundColor: '#f5f0e6' }}>
                      {translate('import_csv.col_email', { _: 'Correo' })}
                    </TableCell>
                    <TableCell scope="col" sx={{ fontWeight: 700, fontSize: '11px', backgroundColor: '#f5f0e6' }}>
                      {translate('import_csv.col_phone', { _: 'Teléfono' })}
                    </TableCell>
                    <TableCell scope="col" sx={{ fontWeight: 700, fontSize: '11px', backgroundColor: '#f5f0e6' }}>
                      {translate('import_csv.col_gender', { _: 'Género' })}
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {parsedRows.slice(0, 10).map((row, index) => (
                    <TableRow key={index} sx={{ '&:hover': { backgroundColor: '#faf7f2' } }}>
                      <TableCell>
                        {row.isValid ? (
                          <>
                            <CheckCircleOutlinedIcon aria-hidden="true" sx={{ color: '#2e7d32', fontSize: 16, verticalAlign: 'middle' }} />
                            <span className="sr-only">
                              {translate('import_csv.row_valid', { _: 'Válido' })}
                            </span>
                          </>
                        ) : (
                          <>
                            <ErrorOutlineOutlinedIcon aria-hidden="true" sx={{ color: '#d32f2f', fontSize: 16, verticalAlign: 'middle' }} />
                            <span className="sr-only">
                              {translate('import_csv.row_invalid', { _: 'Inválido' })}
                            </span>
                          </>
                        )}
                      </TableCell>
                      <TableCell sx={{ fontSize: '12px', fontWeight: 600 }}>
                        {row.firstname} {row.lastname}
                      </TableCell>
                      <TableCell sx={{ fontSize: '12px' }}>{row.email}</TableCell>
                      <TableCell sx={{ fontSize: '12px' }}>{row.phone}</TableCell>
                      <TableCell sx={{ fontSize: '12px' }}>{row.gender ? 'M' : 'F'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
          borderTop: '1px solid rgba(3, 37, 23, 0.1)',
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'flex-end',
          gap: 1,
          '& > .MuiButton-root': {
            width: { xs: '100%', sm: 'auto' },
            minHeight: 38,
            m: '0 !important',
          },
        }}
      >
        <Button
          type="button"
          variant="outlined"
          onClick={handleClose}
          disabled={importing}
          sx={{
            borderColor: 'rgba(3, 37, 23, 0.3)',
            color: '#032517',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            textTransform: 'none',
          }}
        >
          {translate('import_csv.cancel', { _: 'Cancelar' })}
        </Button>

        <Button
          type="button"
          variant="contained"
          disabled={validCount === 0 || importing}
          onClick={handleExecuteImport}
          startIcon={importing ? <CircularProgress size={16} color="inherit" /> : <UploadFileIcon aria-hidden="true" />}
          sx={{
            backgroundColor: '#032517',
            color: '#fcf9f4',
            fontFamily: "'Inter', sans-serif",
            fontWeight: 700,
            textTransform: 'none',
            px: 3,
            '&:hover': {
              backgroundColor: '#1b3b2b',
            },
          }}
        >
          {importing
            ? translate('import_csv.importing', { _: 'Importando...' })
            : translate('import_csv.import_now', { _: 'Confirmar e Importar' })}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
