import { describe, it, expect } from 'vitest';
import { es } from './es';
import { en } from './en';
import { i18nProvider } from '../i18nProvider';

const getKeys = (obj, prefix = '') => {
  return Object.keys(obj).reduce((res, el) => {
    if (Array.isArray(obj[el])) {
      return res;
    } else if (typeof obj[el] === 'object' && obj[el] !== null) {
      return [...res, ...getKeys(obj[el], prefix + el + '.')];
    }
    return [...res, prefix + el];
  }, []);
};

describe('Bilingual Translations Parity (es & en)', () => {
  it('contains all essential namespaces in both languages', () => {
    const requiredNamespaces = [
      'app',
      'common',
      'auth',
      'register_modal',
      'demo_banner',
      'features',
      'measurement_show',
      'user_show',
      'nutritionist_show',
      'results',
      'somatotype',
      'myroot',
      'resources',
      'user_list',
      'measurement_list',
      'nutritionist_list',
      'referenced_somatotype_list',
      'measurement_form',
      'user_form',
      'tour',
      'profile',
      'forgot_password',
      'import_csv',
      'pdf_report',
      'voice_assistant',
    ];
    requiredNamespaces.forEach((ns) => {
      expect(es[ns], `Missing namespace ${ns} in es`).toBeDefined();
      expect(en[ns], `Missing namespace ${ns} in en`).toBeDefined();
    });
  });

  it('has identical keys in custom app namespaces and resources between es and en', () => {
    const customNamespaces = [
      'app',
      'common',
      'auth',
      'register_modal',
      'demo_banner',
      'features',
      'measurement_show',
      'user_show',
      'nutritionist_show',
      'results',
      'somatotype',
      'myroot',
      'resources',
      'user_list',
      'measurement_list',
      'nutritionist_list',
      'referenced_somatotype_list',
      'measurement_form',
      'user_form',
      'tour',
      'profile',
      'forgot_password',
      'import_csv',
      'pdf_report',
      'voice_assistant',
    ];

    customNamespaces.forEach((ns) => {
      const esSubKeys = getKeys(es[ns] || {}, `${ns}.`);
      const enSubKeys = getKeys(en[ns] || {}, `${ns}.`);

      const missingInEn = esSubKeys.filter((k) => !enSubKeys.includes(k));
      const missingInEs = enSubKeys.filter((k) => !esSubKeys.includes(k));

      expect(missingInEn, `Keys in es.${ns} missing from en.${ns}`).toEqual([]);
      expect(missingInEs, `Keys in en.${ns} missing from es.${ns}`).toEqual([]);
    });
  });

  it('i18nProvider translates core and v1.0 keys accurately in both Spanish and English', async () => {
    expect(i18nProvider.translate('app.title')).toBe('Atelier Antropometría');
    expect(i18nProvider.translate('features.title')).toBe('Configuración de Módulos & Funcionalidades');
    expect(i18nProvider.translate('auth.try_demo_button')).toBe('Probar Demo Instantánea (Sin Registro)');
    expect(i18nProvider.translate('measurement_form.protocol_level2')).toBe(
      'Nivel 2 (Perfil Completo Kerr 5 Masas)'
    );
    expect(i18nProvider.translate('pdf_report.kerr_title')).toBe(
      'FRACCIONAMIENTO ANATÓMICO 5 MASAS (KERR 1988)'
    );

    await i18nProvider.changeLocale('en');
    expect(i18nProvider.translate('app.title')).toBe('Anthropometry Atelier');
    expect(i18nProvider.translate('features.title')).toBe('Module & Feature Configuration');
    expect(i18nProvider.translate('auth.try_demo_button')).toBe('Try Instant Demo (No Signup)');
    expect(i18nProvider.translate('measurement_form.protocol_level2')).toBe(
      'Level 2 (Full Profile Kerr 5-Way)'
    );
    expect(i18nProvider.translate('pdf_report.kerr_title')).toBe(
      '5-WAY ANATOMICAL FRACTIONATION (KERR 1988)'
    );

    // Revert back to default
    await i18nProvider.changeLocale('es');
    expect(i18nProvider.translate('app.title')).toBe('Atelier Antropometría');
    expect(i18nProvider.translate('auth.password')).toBe('Contraseña');
    expect(i18nProvider.translate('ra.message.not_found')).not.toMatch(/\.$/);
    expect(i18nProvider.translate('tour.highlights_title')).toBe('Puntos clave');
  });
});
