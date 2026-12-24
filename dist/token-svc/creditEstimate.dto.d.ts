/**
 * the credit-denominated replacement for the retired
 * cents pre-flight, `POST /organizations/:orgId/token-svc/budget/check`.
 *
 * The old route answered two questions at once: "what will this call cost?"
 * (priced in the BROWSER, from public catalog micro-cents) and "may this org
 * proceed?" (the cents budget verdict). The cents dimension is gone, so the
 * two split: the verdict half is served by the existing
 * `GET .../token-svc/credit/balance` (`CreditVerdictDTO`), and the pricing
 * half is this pair.
 *
 * The conversion moved to the server deliberately. Credits are token-svc's
 * unit and the peg is its pricing data, so a browser cannot denominate a
 * charge without being handed the pricing internals it would need to do it —
 * and svc already owns the exact formula (`creditEstimate.ts`, contract-tested
 * against token-svc's own). Keeping one implementation is what stops the
 * estimate the user reads from drifting away from the charge they are billed.
 */
export declare class TokenEstimateDTO {
    inputTokens: string;
    outputTokens: string;
    cacheWriteTokens?: string;
    cacheReadTokens?: string;
}
export declare class CreditEstimateRequestDTO {
    llm: string;
    model: string;
    estimate: TokenEstimateDTO;
}
export declare class CreditEstimateDTO {
    modelKnown: boolean;
    /**
     * Null is a real answer, not an error, and the two null reasons are
     * deliberately NOT distinguished on the wire: an uncatalogued model
     * (`modelKnown: false`) and an unreadable credit peg (`modelKnown: true`)
     * both mean "we will not show a number we cannot stand behind". Showing a
     * confident `0` for either is the failure mode this field exists to avoid.
     */
    estimatedCreditsMicro: string | null;
}
