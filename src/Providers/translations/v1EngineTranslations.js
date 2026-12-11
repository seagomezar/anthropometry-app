import { es as rootEs } from './es';
import { en as rootEn } from './en';

export const es = {
  results: rootEs.results,
  measurement_form: rootEs.measurement_form,
  user_form: rootEs.user_form,
  resources: {
    user: rootEs.resources.user,
    measurement: rootEs.resources.measurement,
    result: rootEs.resources.result,
  },
};

export const en = {
  results: rootEn.results,
  measurement_form: rootEn.measurement_form,
  user_form: rootEn.user_form,
  resources: {
    user: rootEn.resources.user,
    measurement: rootEn.resources.measurement,
    result: rootEn.resources.result,
  },
};

export const v1EngineTranslations = { es, en };
export default v1EngineTranslations;
