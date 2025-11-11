// This file manages the connection and token for the T-Invest API.
import { TINVEST_APP_NAME } from '../constants';

const API_BASE_URL = 'https://invest-public-api.tinkoff.ru/rest/';
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

let authToken: string | null = null;
let accountId: string | null = null;

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const makeApiRequest = async <T>(endpoint: string, method: 'GET' | 'POST' = 'POST', body: object = {}): Promise<T> => {
    if (!authToken) {
        throw new Error('T-Invest API token is not set.');
    }

    for (let i = 0; i < MAX_RETRIES; i++) {
        try {
            const headers: HeadersInit = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`,
                'x-app-name': TINVEST_APP_NAME,
            };

            const config: RequestInit = {
                method,
                headers,
                body: method === 'POST' ? JSON.stringify(body) : undefined,
            };

            const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

            if (!response.ok) {
                let errorToThrow: Error;
                try {
                    const errorData = await response.json();
                    const code = errorData.code || 'Unknown';
                    const message = errorData.message || 'No message provided';
                    const description = errorData.description ? ` (${errorData.description})` : '';
                    const detailedMessage = `[${code}] ${message}${description}`;
                    errorToThrow = new Error(detailedMessage);
                    console.error(`T-Invest API Error Details:`, JSON.stringify(errorData, null, 2));
                } catch (e) {
                    const textError = await response.text();
                    errorToThrow = new Error(textError || `HTTP error! status: ${response.status}`);
                }
                throw errorToThrow;
            }

            const responseText = await response.text();
            // The JSON.parse can also throw an error (like Unterminated string) which will be caught below
            return responseText ? JSON.parse(responseText) : ({} as T);

        } catch (error) {
            console.warn(`[TInvest API] Attempt ${i + 1}/${MAX_RETRIES} failed for endpoint ${endpoint}. Error: ${error instanceof Error ? error.message : 'Unknown'}`);
            if (i === MAX_RETRIES - 1) {
                // If this was the last retry, re-throw the error to let the caller handle it.
                throw error;
            }
            // Wait with exponential backoff before the next retry
            const delay = RETRY_DELAY_MS * Math.pow(2, i);
            await sleep(delay);
        }
    }
    // This line should theoretically be unreachable, but it's a safeguard.
    throw new Error(`API request failed after ${MAX_RETRIES} attempts.`);
};

export const setAuthToken = (token: string) => {
    authToken = token;
    accountId = null; // Reset account ID when token changes
};

export const getAccountId = async (): Promise<string> => {
    if (accountId) {
        return accountId;
    }
    const { accounts } = await makeApiRequest<{ accounts: { id: string, name: string, type: string }[] }>('tinkoff.public.invest.api.contract.v1.UsersService/GetAccounts', 'POST', {});
    const brokerageAccount = accounts.find(acc => acc.type === 'ACCOUNT_TYPE_TINKOFF'); 
    if (!brokerageAccount) {
        throw new Error('No active T-Bank brokerage account found.');
    }
    accountId = brokerageAccount.id;
    return accountId;
};

export { makeApiRequest };