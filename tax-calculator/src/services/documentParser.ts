import Anthropic from '@anthropic-ai/sdk';
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages';

export type FormType =
  | 'W-2'
  | '1099-INT'
  | '1099-DIV'
  | '1099-NEC'
  | '1099-SA'
  | '1099-R'
  | '1098'
  | '5498-SA'
  | 'unknown';

export interface ParsedW2 {
  formType: 'W-2';
  employerName: string | null;
  box1Wages: number | null;
  box12Codes: { code: string; amount: number }[];
  box14: { description: string; amount: number }[];
}

export interface Parsed1099INT {
  formType: '1099-INT';
  payerName: string | null;
  box1Interest: number | null;
  box3SavingsBondInterest: number | null;
}

export interface Parsed1099DIV {
  formType: '1099-DIV';
  payerName: string | null;
  box1aOrdinaryDividends: number | null;
  box1bQualifiedDividends: number | null;
  box2aLongTermCapitalGains: number | null;
}

export interface Parsed1099NEC {
  formType: '1099-NEC';
  payerName: string | null;
  box1NonemployeeCompensation: number | null;
}

export interface Parsed1099SA {
  formType: '1099-SA';
  box1GrossDistribution: number | null;
  box5AccountType: string | null;
}

export interface Parsed1099R {
  formType: '1099-R';
  payerName: string | null;
  box1GrossDistribution: number | null;
  box2aTaxableAmount: number | null;
  box7DistributionCode: string | null;
}

export interface Parsed1098 {
  formType: '1098';
  lenderName: string | null;
  box1MortgageInterest: number | null;
  box5MortgageInsurancePremiums: number | null;
}

export interface Parsed5498SA {
  formType: '5498-SA';
  box2TotalContributions: number | null;
  box5FairMarketValue: number | null;
}

export type ParsedForm =
  | ParsedW2
  | Parsed1099INT
  | Parsed1099DIV
  | Parsed1099NEC
  | Parsed1099SA
  | Parsed1099R
  | Parsed1098
  | Parsed5498SA;

export interface ParseResult {
  file: File;
  formType: FormType;
  parsed: ParsedForm | null;
  error: string | null;
  status: 'pending' | 'parsing' | 'complete' | 'error';
}

const FORM_PROMPTS: Record<FormType, string> = {
  'W-2': `Extract these fields from this W-2 form. Return ONLY valid JSON, no markdown:
{
  "formType": "W-2",
  "employerName": string or null,
  "box1Wages": number or null,
  "box12Codes": [{"code": string, "amount": number}],
  "box14": [{"description": string, "amount": number}]
}
Box 12 common codes: D=Traditional 401k, W=HSA employer contribution, DD=employer health insurance.
Return null for any field that is unclear or not present. Do not guess.`,

  '1099-INT': `Extract these fields from this 1099-INT form. Return ONLY valid JSON, no markdown:
{
  "formType": "1099-INT",
  "payerName": string or null,
  "box1Interest": number or null,
  "box3SavingsBondInterest": number or null
}
Return null for any field that is unclear or not present. Do not guess.`,

  '1099-DIV': `Extract these fields from this 1099-DIV form. Return ONLY valid JSON, no markdown:
{
  "formType": "1099-DIV",
  "payerName": string or null,
  "box1aOrdinaryDividends": number or null,
  "box1bQualifiedDividends": number or null,
  "box2aLongTermCapitalGains": number or null
}
Return null for any field that is unclear or not present. Do not guess.`,

  '1099-NEC': `Extract these fields from this 1099-NEC form. Return ONLY valid JSON, no markdown:
{
  "formType": "1099-NEC",
  "payerName": string or null,
  "box1NonemployeeCompensation": number or null
}
Return null for any field that is unclear or not present. Do not guess.`,

  '1099-SA': `Extract these fields from this 1099-SA form. Return ONLY valid JSON, no markdown:
{
  "formType": "1099-SA",
  "box1GrossDistribution": number or null,
  "box5AccountType": string or null
}
Return null for any field that is unclear or not present. Do not guess.`,

  '1099-R': `Extract these fields from this 1099-R form. Return ONLY valid JSON, no markdown:
{
  "formType": "1099-R",
  "payerName": string or null,
  "box1GrossDistribution": number or null,
  "box2aTaxableAmount": number or null,
  "box7DistributionCode": string or null
}
Return null for any field that is unclear or not present. Do not guess.`,

  '1098': `Extract these fields from this 1098 Mortgage Interest Statement. Return ONLY valid JSON, no markdown:
{
  "formType": "1098",
  "lenderName": string or null,
  "box1MortgageInterest": number or null,
  "box5MortgageInsurancePremiums": number or null
}
Return null for any field that is unclear or not present. Do not guess.`,

  '5498-SA': `Extract these fields from this 5498-SA form. Return ONLY valid JSON, no markdown:
{
  "formType": "5498-SA",
  "box2TotalContributions": number or null,
  "box5FairMarketValue": number or null
}
Return null for any field that is unclear or not present. Do not guess.`,

  'unknown': `Identify the tax form type in this document and extract key financial fields.
Return ONLY valid JSON, no markdown:
{
  "formType": "W-2" | "1099-INT" | "1099-DIV" | "1099-NEC" | "1099-SA" | "1099-R" | "1098" | "5498-SA" | "unknown",
  "fields": { [key: string]: number | string | null }
}`,
};

export function detectFormType(filename: string): FormType {
  const upper = filename.toUpperCase();
  if (upper.includes('W2') || upper.includes('W-2')) return 'W-2';
  if (upper.includes('1099-INT') || upper.includes('1099INT')) return '1099-INT';
  if (upper.includes('1099-DIV') || upper.includes('1099DIV')) return '1099-DIV';
  if (upper.includes('1099-NEC') || upper.includes('1099NEC')) return '1099-NEC';
  if (upper.includes('1099-SA') || upper.includes('1099SA')) return '1099-SA';
  if (upper.includes('1099-R') || upper.includes('1099R')) return '1099-R';
  if (upper.includes('1098') && !upper.includes('1098-T')) return '1098';
  if (upper.includes('5498-SA') || upper.includes('5498SA')) return '5498-SA';
  return 'unknown';
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function parseDocument(
  file: File,
  formType: FormType,
  apiKey: string
): Promise<ParsedForm> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const base64 = await fileToBase64(file);
  const isPdf = file.type === 'application/pdf';

  const prompt = FORM_PROMPTS[formType] || FORM_PROMPTS['unknown'];

  const validImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
  type ValidImageType = typeof validImageTypes[number];
  const imageMediaType: ValidImageType = validImageTypes.includes(file.type as ValidImageType)
    ? (file.type as ValidImageType)
    : 'image/jpeg';

  const userMessage: MessageParam = isPdf
    ? {
        role: 'user',
        content: [
          {
            type: 'document',
            source: { type: 'base64', media_type: 'application/pdf', data: base64 },
          },
          { type: 'text', text: prompt },
        ],
      }
    : {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: imageMediaType, data: base64 },
          },
          { type: 'text', text: prompt },
        ],
      };

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    system:
      'You are a precise tax document parser. Extract only what is clearly visible. Return only valid JSON with no markdown code blocks, no explanation, no preamble.',
    messages: [userMessage],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  const parsed = JSON.parse(cleaned) as ParsedForm;
  return parsed;
}
