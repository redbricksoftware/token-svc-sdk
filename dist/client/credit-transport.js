export class HttpCreditTransport {
    client;
    mode;
    constructor(client, options) {
        this.client = client;
        this.mode = options?.mode ?? 'org';
    }
    reserve(orgId, body, opts) {
        return this.mode === 'org'
            ? this.client.budget.reserveOrg(orgId, body, opts)
            : this.client.budget.reserve(orgId, body, opts);
    }
    consume(orgId, body, opts) {
        return this.mode === 'org'
            ? this.client.budget.consumeOrg(orgId, body, opts)
            : this.client.budget.consume(orgId, body, opts);
    }
    release(orgId, body, opts) {
        return this.mode === 'org'
            ? this.client.budget.releaseOrg(orgId, body, opts)
            : this.client.budget.release(orgId, body, opts);
    }
    extend(orgId, body, opts) {
        return this.mode === 'org'
            ? this.client.budget.extendOrg(orgId, body, opts)
            : this.client.budget.extend(orgId, body, opts);
    }
    acquireLease(orgId, body, opts) {
        return this.client.budget.acquireLease(orgId, body, opts);
    }
    renewLease(orgId, leaseId, body, opts) {
        return this.client.budget.renewLease(orgId, leaseId, body, opts);
    }
    recordUsage(orgId, body, opts) {
        return this.mode === 'org'
            ? this.client.usage.record(body, opts)
            : this.client.usage.recordAdmin({ ...body, orgId }, opts);
    }
}
