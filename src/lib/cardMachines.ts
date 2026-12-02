import { safeLocalStorageSet } from '../utils/dateUtils';

export interface InfinitePayLinkRates {
  pixFee: number; // Taxa do PIX no Link de Pagamento (padrão 0.00%)
  passInterestToCustomer: boolean; // true = cliente assume juros de parcelamento no Link; false = loja absorve as taxas
  creditInstallments: { [key: number]: number }; // 1x a 12x específicas do Link de Pagamento InfinitePay
}

export interface CardMachineConfig {
  id: string;
  name: string;
  debitFee: number;
  creditInstallments: { [key: number]: number }; // 1x to 12x rates represented as percentages (e.g. 1: 3.16, 2: 4.38...)
  debitDiscount?: number;   // discount/rate option for debit machine payment
  creditDiscount?: number;  // discount/rate option for credit machine payment
  linkRates?: InfinitePayLinkRates; // Taxas específicas para Link de Pagamento Online (InfinitePay)
}

export const DEFAULT_INFINITEPAY_LINK_RATES: InfinitePayLinkRates = {
  pixFee: 0.00,
  passInterestToCustomer: false,
  creditInstallments: {
    1: 4.20,
    2: 6.09,
    3: 7.01,
    4: 7.91,
    5: 8.80,
    6: 9.67,
    7: 12.59,
    8: 13.42,
    9: 14.25,
    10: 15.06,
    11: 15.87,
    12: 16.66
  }
};

export const DEFAULT_CARD_MACHINES: CardMachineConfig[] = [
  {
    id: 'infinitepay',
    name: 'InfinitePay (InfiniteTap Visa/Master)',
    debitFee: 1.37,
    debitDiscount: 0,
    creditDiscount: 0,
    creditInstallments: {
      1: 3.15,
      2: 5.39,
      3: 6.12,
      4: 6.85,
      5: 7.57,
      6: 8.28,
      7: 8.99,
      8: 9.69,
      9: 10.38,
      10: 11.06,
      11: 11.74,
      12: 12.40
    },
    linkRates: {
      ...DEFAULT_INFINITEPAY_LINK_RATES,
      creditInstallments: { ...DEFAULT_INFINITEPAY_LINK_RATES.creditInstallments }
    }
  },
  {
    id: 'infinitepay-elo-amex',
    name: 'InfinitePay (InfiniteTap Elo/Amex)',
    debitFee: 2.58,
    debitDiscount: 0,
    creditDiscount: 0,
    creditInstallments: {
      1: 4.91,
      2: 6.47,
      3: 7.20,
      4: 7.92,
      5: 8.63,
      6: 9.33,
      7: 10.03,
      8: 10.72,
      9: 11.41,
      10: 12.08,
      11: 12.75,
      12: 13.41
    }
  },
  {
    id: 'saipay',
    name: 'Saipay (PagSeguro)',
    debitFee: 1.69,
    debitDiscount: 0,
    creditDiscount: 0,
    creditInstallments: {
      1: 3.79,
      2: 5.49,
      3: 6.99,
      4: 7.99,
      5: 8.99,
      6: 9.99,
      7: 10.99,
      8: 11.99,
      9: 12.99,
      10: 13.99,
      11: 14.99,
      12: 15.99
    }
  },
  {
    id: 'mercadopago',
    name: 'Mercado Pago',
    debitFee: 1.99,
    debitDiscount: 0,
    creditDiscount: 0,
    creditInstallments: {
      1: 4.74,
      2: 6.34,
      3: 7.34,
      4: 8.34,
      5: 9.34,
      6: 10.34,
      7: 11.34,
      8: 12.34,
      9: 13.34,
      10: 14.34,
      11: 15.34,
      12: 16.34
    }
  },
  {
    id: 'ton',
    name: 'Ton (Ultra)',
    debitFee: 1.39,
    debitDiscount: 0,
    creditDiscount: 0,
    creditInstallments: {
      1: 3.18,
      2: 4.69,
      3: 5.39,
      4: 6.09,
      5: 6.79,
      6: 7.49,
      7: 8.19,
      8: 8.89,
      9: 9.59,
      10: 10.29,
      11: 10.99,
      12: 11.69
    }
  },
  {
    id: 'stone',
    name: 'Stone',
    debitFee: 1.50,
    debitDiscount: 0,
    creditDiscount: 0,
    creditInstallments: {
      1: 3.50,
      2: 4.90,
      3: 5.80,
      4: 6.50,
      5: 7.20,
      6: 7.90,
      7: 8.60,
      8: 9.30,
      9: 10.00,
      10: 10.70,
      11: 11.40,
      12: 12.10
    }
  }
];

function isLegacyInfinitePayTapDefaults(m: any): boolean {
  if (!m) return false;
  return (
    Math.abs(Number(m.debitFee) - 1.38) < 0.001 &&
    Math.abs(Number(m.creditInstallments?.[1]) - 3.16) < 0.001 &&
    Math.abs(Number(m.creditInstallments?.[12]) - 10.38) < 0.001
  );
}

function isLegacyInfinitePayLinkDefaults(link: any): boolean {
  if (!link || !link.creditInstallments) return true;
  return (
    Math.abs(Number(link.creditInstallments?.[1]) - 3.16) < 0.001 &&
    Math.abs(Number(link.creditInstallments?.[12]) - 10.38) < 0.001
  );
}

function hydrateMachineConfigs(parsed: any[]): CardMachineConfig[] {
  if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CARD_MACHINES;
  const hydrated = parsed.map((m: any) => {
    const def = DEFAULT_CARD_MACHINES.find(d => d.id === m?.id);
    if (m?.id === 'infinitepay') {
      const migrateTap = isLegacyInfinitePayTapDefaults(m);
      const effectiveTapDebit = migrateTap ? def!.debitFee : Number(m.debitFee ?? def!.debitFee);
      const effectiveTapInstallments = migrateTap
        ? { ...def!.creditInstallments }
        : (m.creditInstallments || def!.creditInstallments);

      const existingLink = m.linkRates || {};
      const migrateLink = isLegacyInfinitePayLinkDefaults(existingLink);
      const linkCreditInstallments: { [key: number]: number } = {};
      for (let i = 1; i <= 12; i++) {
        const rawVal = existingLink.creditInstallments?.[i];
        linkCreditInstallments[i] = migrateLink
          ? DEFAULT_INFINITEPAY_LINK_RATES.creditInstallments[i]
          : (rawVal !== undefined && rawVal !== null && !Number.isNaN(Number(rawVal))
              ? Number(rawVal)
              : DEFAULT_INFINITEPAY_LINK_RATES.creditInstallments[i]);
      }

      return {
        ...(def || {}),
        ...m,
        name: m.name === 'InfinitePay' ? def!.name : (m.name || def!.name),
        debitFee: effectiveTapDebit,
        creditInstallments: effectiveTapInstallments,
        linkRates: {
          pixFee:
            existingLink.pixFee !== undefined && !Number.isNaN(Number(existingLink.pixFee))
              ? Number(existingLink.pixFee)
              : DEFAULT_INFINITEPAY_LINK_RATES.pixFee,
          passInterestToCustomer: Boolean(existingLink.passInterestToCustomer),
          creditInstallments: linkCreditInstallments
        }
      };
    }
    return {
      ...(def || {}),
      ...m
    };
  });

  if (!hydrated.some(m => m.id === 'infinitepay-elo-amex')) {
    const eloAmexDef = DEFAULT_CARD_MACHINES.find(d => d.id === 'infinitepay-elo-amex');
    if (eloAmexDef) {
      const idx = hydrated.findIndex(m => m.id === 'infinitepay');
      hydrated.splice(idx >= 0 ? idx + 1 : 0, 0, eloAmexDef);
    }
  }

  return hydrated;
}

export function getCardMachinesConfig(): CardMachineConfig[] {
  const saved = localStorage.getItem('ap_card_machines_rates');
  if (!saved) {
    // If not saved yet, initialize it
    safeLocalStorageSet('ap_card_machines_rates', JSON.stringify(DEFAULT_CARD_MACHINES));
    return DEFAULT_CARD_MACHINES;
  }
  try {
    return hydrateMachineConfigs(JSON.parse(saved));
  } catch (e) {
    console.warn('Error reading ap_card_machines_rates from localStorage, using default.', e);
    return DEFAULT_CARD_MACHINES;
  }
}

export function saveCardMachinesConfig(configs: CardMachineConfig[]): void {
  const hydrated = hydrateMachineConfigs(configs);
  safeLocalStorageSet('ap_card_machines_rates', JSON.stringify(hydrated));
  try {
    window.dispatchEvent(new Event('ap-card-machines-updated'));
  } catch {}
}

export function getInfinitePayMachineConfig(): CardMachineConfig {
  const configs = getCardMachinesConfig();
  return configs.find(c => c.id === 'infinitepay') || DEFAULT_CARD_MACHINES[0];
}

export interface InfinitePayLinkEstimate {
  grossAmount: number;
  passInterestToCustomer: boolean;
  pixFeePercent: number;
  pixFeeAmount: number;
  pixNetAmount: number;
  credit1xFeePercent: number;
  credit1xFeeAmount: number;
  credit1xNetAmount: number;
  selectedInstallments: number;
  selectedCreditFeePercent: number;
  selectedCreditFeeAmount: number;
  selectedCreditNetAmount: number;
  credit12xFeePercent: number;
  credit12xFeeAmount: number;
  credit12xNetAmount: number;
}

export function calculateInfinitePayLinkEstimate(
  amount: number,
  selectedInstallments: number = 3,
  overridePassInterest?: boolean
): InfinitePayLinkEstimate {
  const gross = Math.max(0, Number(amount || 0));
  const inst = Math.min(12, Math.max(1, Math.round(Number(selectedInstallments || 1))));
  const machine = getInfinitePayMachineConfig();
  const linkRates = machine.linkRates || {
    ...DEFAULT_INFINITEPAY_LINK_RATES,
    creditInstallments: { ...DEFAULT_INFINITEPAY_LINK_RATES.creditInstallments }
  };

  const passInterest =
    overridePassInterest !== undefined
      ? overridePassInterest
      : Boolean(linkRates.passInterestToCustomer);

  const pixFeePercent = Number(linkRates.pixFee ?? 0);
  const credit1xFeePercent = Number(
    linkRates.creditInstallments?.[1] ?? DEFAULT_INFINITEPAY_LINK_RATES.creditInstallments[1]
  );

  const rawSelectedCreditPercent = Number(
    linkRates.creditInstallments?.[inst] ?? DEFAULT_INFINITEPAY_LINK_RATES.creditInstallments[inst] ?? credit1xFeePercent
  );
  const selectedCreditFeePercent =
    passInterest && inst > 1 ? credit1xFeePercent : rawSelectedCreditPercent;

  const raw12xPercent = Number(
    linkRates.creditInstallments?.[12] ?? DEFAULT_INFINITEPAY_LINK_RATES.creditInstallments[12]
  );
  const credit12xFeePercent = passInterest ? credit1xFeePercent : raw12xPercent;

  const calcNet = (pct: number) => {
    const fee = Number(((gross * pct) / 100).toFixed(2));
    const net = Number(Math.max(0, gross - fee).toFixed(2));
    return { fee, net };
  };

  const pix = calcNet(pixFeePercent);
  const c1x = calcNet(credit1xFeePercent);
  const cSel = calcNet(selectedCreditFeePercent);
  const c12x = calcNet(credit12xFeePercent);

  return {
    grossAmount: gross,
    passInterestToCustomer: passInterest,
    pixFeePercent,
    pixFeeAmount: pix.fee,
    pixNetAmount: pix.net,
    credit1xFeePercent,
    credit1xFeeAmount: c1x.fee,
    credit1xNetAmount: c1x.net,
    selectedInstallments: inst,
    selectedCreditFeePercent,
    selectedCreditFeeAmount: cSel.fee,
    selectedCreditNetAmount: cSel.net,
    credit12xFeePercent,
    credit12xFeeAmount: c12x.fee,
    credit12xNetAmount: c12x.net
  };
}

/**
 * Calculates net revenue for a completed sale using exact DB valor_liquido when present,
 * or InfinitePay Online Link rates (0.00% Pix, 4.20%-16.66% Card) / machine rates as fallback.
 */
export function calculateSaleNetAmount(sale: any, machinesOverride?: CardMachineConfig[]): number {
  if (!sale) return 0;
  if (sale.valor_liquido !== undefined && sale.valor_liquido !== null && Number(sale.valor_liquido) > 0) {
    return Number(sale.valor_liquido);
  }

  const machines = machinesOverride || getCardMachinesConfig();
  const infinitePayMach = machines.find(m => m.id === 'infinitepay') || machines[0] || DEFAULT_CARD_MACHINES[0];
  const linkRates = infinitePayMach.linkRates || DEFAULT_INFINITEPAY_LINK_RATES;
  const pixRate = Math.max(0, Number(linkRates.pixFee ?? 0)) / 100; // 0.00% (integral)
  const defaultDebitRate = (infinitePayMach.debitFee ?? 1.37) / 100;
  const defaultOnline1xRate = (linkRates.creditInstallments?.[1] ?? 4.20) / 100;
  const channelLower = String(sale.channel || '').toLowerCase();
  const isOnlineSale =
    channelLower.includes('online') ||
    channelLower.includes('site') ||
    channelLower.includes('e-commerce') ||
    channelLower.includes('vitrine');

  const totalAmount = Number(sale.total || 0);
  let totalFee = 0;

  const paymentsList = Array.isArray(sale.payments)
    ? sale.payments
    : (typeof sale.payments === 'string'
        ? (() => { try { return JSON.parse(sale.payments); } catch { return []; } })()
        : []);

  if (Array.isArray(paymentsList) && paymentsList.length > 0) {
    paymentsList.forEach((p: any) => {
      const pAmount = Number(p.amount || 0);
      if (p.netAmount !== undefined && p.netAmount !== null && pAmount > 0) {
        totalFee += Math.max(0, pAmount - Number(p.netAmount));
        return;
      }

      const method = String(p.method || '').toLowerCase();
      let rate = 0;
      if (method.includes('dinheiro') || method.includes('espécie') || method.includes('especie')) {
        rate = 0;
      } else if (method.includes('pix') && !method.includes('cart')) {
        rate = pixRate;
      } else if (method.includes('debit') || method.includes('debito') || method.includes('débito')) {
        rate = p.cardFeePercent !== undefined ? Number(p.cardFeePercent) / 100 : defaultDebitRate;
      } else if (
        method.includes('link') ||
        method.includes('infinite') ||
        method.includes('credit') ||
        method.includes('credito') ||
        method.includes('crédito') ||
        method.includes('cart')
      ) {
        if (p.cardFeePercent !== undefined) {
          rate = Number(p.cardFeePercent) / 100;
        } else {
          const inst = Math.min(12, Math.max(1, Number(p.installments || 1)));
          const isOnlineOrLink = method.includes('link') || method.includes('infinite') || isOnlineSale;
          if (isOnlineOrLink) {
            if (linkRates.passInterestToCustomer && inst > 1) {
              rate = defaultOnline1xRate;
            } else {
              rate = (linkRates.creditInstallments?.[inst] ?? (defaultOnline1xRate * 100)) / 100;
            }
          } else {
            const mach = machines.find(m => m.id === p.cardMachine) || infinitePayMach;
            rate = (mach?.creditInstallments?.[inst] ?? (defaultOnline1xRate * 100)) / 100;
          }
        }
      }
      totalFee += pAmount * rate;
    });
  } else {
    totalFee = totalAmount * defaultOnline1xRate;
  }

  return Math.max(0, totalAmount - totalFee);
}

/**
 * Calculates net values and fee values for card transactions
 */
export function calculateCardDetails(
  amount: number,
  machineId: string,
  isCredit: boolean,
  installments: number = 1,
  customFee?: number
): { feePercent: number; feeAmount: number; netAmount: number } {
  const configs = getCardMachinesConfig();
  const machine = configs.find(c => c.id === machineId) || configs[0];
  
  let feePercent = 0;
  if (customFee !== undefined) {
    feePercent = customFee;
  } else if (!isCredit) {
    feePercent = machine.debitFee;
  } else {
    feePercent = machine.creditInstallments[installments] || 0;
  }

  const feeAmount = (amount * feePercent) / 100;
  const netAmount = amount - feeAmount;

  return {
    feePercent,
    feeAmount,
    netAmount
  };
}
