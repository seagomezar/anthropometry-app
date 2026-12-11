import { es as rootEs } from './es';
import { en as rootEn } from './en';

export const es = {
  auth: rootEs.auth,
  register_modal: rootEs.register_modal,
  demo_banner: rootEs.demo_banner,
  profile: rootEs.profile,
};

export const en = {
  auth: rootEn.auth,
  register_modal: rootEn.register_modal,
  demo_banner: rootEn.demo_banner,
  profile: rootEn.profile,
};

export const v1AuthTranslations = { es, en };
export default v1AuthTranslations;
