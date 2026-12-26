import type {
  ConsumeCreditRequestDTO,
  ConsumeCreditResponseDTO,
  ExtendCreditRequestDTO,
  ExtendCreditResponseDTO,
  LeaseCreditRequestDTO,
  LeaseCreditResponseDTO,
  PostUsageDTO,
  ReleaseCreditRequestDTO,
  ReleaseCreditResponseDTO,
  RenewCreditLeaseRequestDTO,
  RenewCreditLeaseResponseDTO,
  ReserveCreditRequestDTO,
  ReserveCreditResponseDTO,
  UsageEventResponseDTO,
} from '../types/dtos.js';
import type { TokenSvcClient, TokenSvcRequestOptions } from './client.js';

/**
 * Pluggable transport for credit reservation, leasing, and usage reconciliation.
 *
 * Implementations include:
 * - {@link HttpCreditTransport} (calls token-svc over HTTP via TokenSvcClient)
 * - In-process embedded transports returned by `EmbeddedTokenSvc.asCreditGateTransport()`
 *   (calls core services directly against Postgres/Redis with zero HTTP hop).
 */
export interface CreditGateTransport {
  reserve(
    orgId: string,
    body: ReserveCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ReserveCreditResponseDTO>;
  consume(
    orgId: string,
    body: ConsumeCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ConsumeCreditResponseDTO>;
  release(
    orgId: string,
    body: ReleaseCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ReleaseCreditResponseDTO>;
  extend(
    orgId: string,
    body: ExtendCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ExtendCreditResponseDTO>;
  acquireLease(
    orgId: string,
    body: LeaseCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<LeaseCreditResponseDTO>;
  renewLease(
    orgId: string,
    leaseId: string,
    body: RenewCreditLeaseRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<RenewCreditLeaseResponseDTO>;
  recordUsage?(
    orgId: string,
    body: PostUsageDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<UsageEventResponseDTO>;
}

export interface HttpCreditTransportOptions {
  /**
   * Auth route mode:
   * - `'org'` (default): uses org-scoped `/v1/organizations/:orgId/credit/*` endpoints
   *   with a scoped runtime key (`credit:reserve`). No admin/god key required on the hot path.
   * - `'admin'`: uses legacy `/v1/admin/organizations/:orgId/credit/*` endpoints.
   */
  mode?: 'org' | 'admin';
}

export class HttpCreditTransport implements CreditGateTransport {
  private readonly mode: 'org' | 'admin';

  constructor(
    private readonly client: TokenSvcClient,
    options?: HttpCreditTransportOptions,
  ) {
    this.mode = options?.mode ?? 'org';
  }

  reserve(
    orgId: string,
    body: ReserveCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ReserveCreditResponseDTO> {
    return this.mode === 'org'
      ? this.client.budget.reserveOrg(orgId, body, opts)
      : this.client.budget.reserve(orgId, body, opts);
  }

  consume(
    orgId: string,
    body: ConsumeCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ConsumeCreditResponseDTO> {
    return this.mode === 'org'
      ? this.client.budget.consumeOrg(orgId, body, opts)
      : this.client.budget.consume(orgId, body, opts);
  }

  release(
    orgId: string,
    body: ReleaseCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ReleaseCreditResponseDTO> {
    return this.mode === 'org'
      ? this.client.budget.releaseOrg(orgId, body, opts)
      : this.client.budget.release(orgId, body, opts);
  }

  extend(
    orgId: string,
    body: ExtendCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ExtendCreditResponseDTO> {
    return this.mode === 'org'
      ? this.client.budget.extendOrg(orgId, body, opts)
      : this.client.budget.extend(orgId, body, opts);
  }

  acquireLease(
    orgId: string,
    body: LeaseCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<LeaseCreditResponseDTO> {
    return this.client.budget.acquireLease(orgId, body, opts);
  }

  renewLease(
    orgId: string,
    leaseId: string,
    body: RenewCreditLeaseRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<RenewCreditLeaseResponseDTO> {
    return this.client.budget.renewLease(orgId, leaseId, body, opts);
  }

  recordUsage(
    orgId: string,
    body: PostUsageDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<UsageEventResponseDTO> {
    return this.mode === 'org'
      ? this.client.usage.record(body, opts)
      : this.client.usage.recordAdmin({ ...body, orgId }, opts);
  }
}
