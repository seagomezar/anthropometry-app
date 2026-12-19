import * as React from 'react';
import {
  useRecordContext,
  useGetManyReference,
  useTranslate,
} from 'react-admin';
import { Box, MenuItem, Select } from '@mui/material';
import LineChart from '../LineChart/LineChart';
import { generateResults, isMaleGender } from '../../Providers/retultsProvider';

const RESULT_OPTIONS = [
  'weight',
  'endomorph',
  'mesomorph',
  'ectomorph',
  'resultX',
  'resultY',
  'imc',
  'iaks',
  'complexion',
  'raizPT',
  'conicIndex',
  'sumOfPlgs',
  'sumaPlieguesEndo',
  'endoFactor',
  'yhaszFatPercentage',
  'ponderalIndex',
  'faulknerFatPercentage',
  'parizcovaFatPercentage',
  'fatWeight',
  'freeFatWeight',
  'activeMass',
  'residualWeight',
  'desiredWeight',
  'desiredIMC',
  'desiredFat2MethodPercentage',
];

const ISO_CALENDAR_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const compareEvaluationDates = (rawA, rawB) => {
  const strA = typeof rawA === 'string' ? rawA.trim() : '';
  const strB = typeof rawB === 'string' ? rawB.trim() : '';
  if (ISO_CALENDAR_DATE_RE.test(strA) && ISO_CALENDAR_DATE_RE.test(strB)) {
    if (strA !== strB) return strA < strB ? -1 : 1;
    return 0;
  }
  const dateA = strA ? Date.parse(strA) : NaN;
  const dateB = strB ? Date.parse(strB) : NaN;
  if (!Number.isNaN(dateA) && !Number.isNaN(dateB) && dateA !== dateB) {
    return dateA - dateB;
  }
  return 0;
};

const sortMeasurementsChronologically = (items) =>
  items.toSorted((a, b) => {
    const dateDiff = compareEvaluationDates(a?.evaluation_date, b?.evaluation_date);
    if (dateDiff !== 0) return dateDiff;
    const ctrlA = Number.parseInt(a?.control, 10);
    const ctrlB = Number.parseInt(b?.control, 10);
    if (!Number.isNaN(ctrlA) && !Number.isNaN(ctrlB) && ctrlA !== ctrlB) {
      return ctrlA - ctrlB;
    }
    return (Number(a?.id) || 0) - (Number(b?.id) || 0);
  });

const ResultsFieldChart = () => {
  const record = useRecordContext();
  const translate = useTranslate();
  const [selectedOption, setSelectedOption] = React.useState('imc');
  const metricSelectLabel = translate('results.col_parameter', {
    _: 'Variable / Parámetro',
  });
  const { data } = useGetManyReference(
    'measurement',
    {
      target: 'user_id',
      id: record?.id,
    },
    {
      enabled: Boolean(record?.id),
    }
  );

  const { dataX, dataY } = React.useMemo(() => {
    if (!Array.isArray(data) || !record) {
      return { dataX: [], dataY: [] };
    }
    const sortedData = sortMeasurementsChronologically(data);
    const isMale = isMaleGender(record.gender);
    const results = sortedData.map((d) =>
      generateResults(d, d.height, d.weight, isMale)
    );
    return {
      dataX: sortedData.map((e) => e.evaluation_date),
      dataY: results.map((e, idx) => {
        if (selectedOption === 'weight') {
          const w = sortedData[idx]?.weight;
          return w !== null && w !== undefined && w !== '' && Number.isFinite(Number(w))
            ? Number(w)
            : null;
        }
        return e[selectedOption];
      }),
    };
  }, [data, record, selectedOption]);

  if (!record) return null;

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <Box
        sx={{
          mb: 2,
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        }}
      >
        <Select
          fullWidth
          variant="outlined"
          inputProps={{ 'aria-label': metricSelectLabel }}
          SelectDisplayProps={{ 'aria-label': metricSelectLabel }}
          MenuProps={{ slotProps: { paper: { sx: { maxHeight: 320 } } } }}
          onChange={(e) => {
            setSelectedOption(e.target.value);
          }}
          value={selectedOption}
          sx={{
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            backgroundColor: '#fcf9f4',
            '& .MuiSelect-select': {
              minHeight: { xs: '48px !important', sm: '40px !important' },
              boxSizing: 'border-box',
              display: 'flex',
              alignItems: 'center',
              py: { xs: 1, sm: 0.75 },
              fontSize: { xs: '16px', sm: '0.9375rem' },
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              pr: 4,
            },
          }}
        >
          {RESULT_OPTIONS.map((o) => (
            <MenuItem
              value={o}
              key={o}
              sx={{ minHeight: { xs: 48, sm: 38 }, fontSize: { xs: '15px', sm: '0.9375rem' } }}
            >
              {translate('resources.result.fields.' + o, { _: o })}
            </MenuItem>
          ))}
        </Select>
      </Box>
      <Box
        sx={{
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        }}
      >
        <LineChart
          title={selectedOption}
          x={dataX}
          y={dataY}
          translationSource="resources.result.fields."
          hideLegend
        />
      </Box>
    </Box>
  );
};

export default ResultsFieldChart;
