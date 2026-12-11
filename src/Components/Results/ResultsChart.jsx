import * as React from 'react';
import { useGetManyReference, useTranslate } from 'react-admin';
import { Box, MenuItem, Select, Card, CardContent } from '@mui/material';
import LineChart from '../LineChart/LineChart';
import { generateResults, isMaleGender } from '../../Providers/retultsProvider';

export const RESULT_OPTIONS = [
  'endomorph',
  'mesomorph',
  'ectomorph',
  'resultX',
  'resultY',
  'sdd',
  'sad',
  'imc',
  'iaks',
  'imo',
  'complexion',
  'raizPT',
  'conicIndex',
  'sumOfPlgs',
  'sumOf8Plgs',
  'sumaPlieguesEndo',
  'endoFactor',
  'yhaszFatPercentage',
  'faulknerFatPercentage',
  'parizcovaFatPercentage',
  'jacksonPollock3FatPct',
  'jacksonPollock7FatPct',
  'durninWomersleyFatPct',
  'targetFatPercentage',
  'ponderalIndex',
  'fatWeight',
  'freeFatWeight',
  'activeMass',
  'residualWeight',
  'leeMuscleMassKg',
  'leeMuscleMassPct',
  'rochaBoneMassKg',
  'rochaBoneMassPct',
  'kerrMuscleKg',
  'kerrAdiposeKg',
  'kerrBoneKg',
  'kerrResidualKg',
  'kerrSkinKg',
  'desiredWeight',
  'desiredIMC',
  'desiredFat2MethodPercentage',
];

const RESULT_FALLBACK_LABELS = {
  sumOf8Plgs: 'Suma de 8 Pliegues ISAK',
  jacksonPollock3FatPct: '% de Grasa Jackson & Pollock (3P)',
  jacksonPollock7FatPct: '% de Grasa Jackson & Pollock (7P)',
  durninWomersleyFatPct: '% de Grasa Durnin & Womersley (4P)',
  targetFatPercentage: '% de Grasa Objetivo Aplicado',
  sdd: 'Distancia de Dispersión (SDD)',
  sad: 'Distancia Actitudinal (SAD)',
  leeMuscleMassKg: 'Masa Muscular Esquelética (Lee)',
  leeMuscleMassPct: '% Masa Muscular (Lee)',
  rochaBoneMassKg: 'Masa Ósea (Rocha)',
  rochaBoneMassPct: '% Masa Ósea (Rocha)',
  imo: 'Índice Músculo-Óseo (IMO)',
  kerrSkinKg: 'Masa de Piel (Kerr)',
  kerrAdiposeKg: 'Masa Adiposa (Kerr)',
  kerrMuscleKg: 'Masa Muscular (Kerr)',
  kerrBoneKg: 'Masa Ósea (Kerr)',
  kerrResidualKg: 'Masa Residual (Kerr)',
};

const KERR_KEY_MAP = {
  kerrSkinKg: 'skinKg',
  kerrAdiposeKg: 'adiposeKg',
  kerrMuscleKg: 'muscleKg',
  kerrBoneKg: 'boneKg',
  kerrResidualKg: 'residualKg',
};

const extractMetricValue = (res, key) => {
  if (!res) return null;
  if (Object.hasOwn(KERR_KEY_MAP, key)) {
    return res.kerr5Way ? (res.kerr5Way[KERR_KEY_MAP[key]] ?? null) : null;
  }
  return res[key] ?? null;
};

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

const ResultsChart = ({ user, referencedSomatotype = null }) => {
  const translate = useTranslate();
  const [selectedOption, setSelectedOption] = React.useState('imc');
  const metricSelectLabel = translate('results.col_parameter', {
    _: 'Variable / Parámetro',
  });
  const { data } = useGetManyReference(
    'measurement',
    {
      target: 'user_id',
      id: user?.id,
    },
    {
      enabled: Boolean(user?.id),
    }
  );

  const { dataX, dataY } = React.useMemo(() => {
    if (!Array.isArray(data) || !user) {
      return { dataX: [], dataY: [] };
    }
    const sortedData = sortMeasurementsChronologically(data);
    const isMale = isMaleGender(user.gender);
    const results = sortedData.map((d) =>
      generateResults(d, d.height, d.weight, isMale, {
        birthday: user?.birthday,
        evaluationDate: d?.evaluation_date,
        userTargets: user,
        referenceSomatotype: referencedSomatotype,
      })
    );
    return {
      dataX: sortedData.map((e) => e.evaluation_date),
      dataY: results.map((e) => extractMetricValue(e, selectedOption)),
    };
  }, [data, user, selectedOption, referencedSomatotype]);

  return (
    <Card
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
          p: { xs: 1.5, sm: 2 },
          pb: 0,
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
          size="small"
          onChange={(e) => {
            setSelectedOption(e.target.value);
          }}
          value={selectedOption}
          sx={{
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            '& .MuiSelect-select': {
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              pr: 4,
            },
          }}
        >
          {RESULT_OPTIONS.map((o) => (
            <MenuItem value={o} key={o}>
              {translate('resources.result.fields.' + o, {
                _: RESULT_FALLBACK_LABELS[o] || o,
              })}
            </MenuItem>
          ))}
        </Select>
      </Box>
      <CardContent
        sx={{
          p: { xs: 1.5, sm: 2 },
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
        />
      </CardContent>
    </Card>
  );
};

export default ResultsChart;
