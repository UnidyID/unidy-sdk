import { Component, Event, type EventEmitter, Host, h, Listen, Prop, State, Watch } from "@stencil/core";
import { jwtDecode } from "jwt-decode";
import type { PaginationMeta } from "../../../api";
import { getUnidyClient } from "../../../api";
import { Auth, type TokenPayload } from "../../../auth";
import { onChange as authOnChange } from "../../../auth/store/auth-store";
import { t } from "../../../i18n";
import { UnidyComponent } from "../../../shared/base/component";
import { loadLocales, renderFragment, renderListContent, translateListError } from "../../../shared/list-renderer";
import { createPaginationStore, type PaginationStore } from "../../../shared/store/pagination-store";
import { waitForConfig } from "../../../shared/store/unidy-store";
import type { Subscription } from "../../api/subscriptions";
import type { Ticket } from "../../api/tickets";

/** Returns true when a ticket is currently held by another user (transferred-away state). */
function isTransferredAway(item: Ticket): boolean {
  return item.holder_id != null && item.holder_id !== item.user_id;
}

/**
 * Adds transfer state relative to the signed-in user so templates can use it
 * in `<ticketable-conditional when="...">`. Tickets only.
 * - `transferable`: the user owns the ticket and currently holds it.
 * - `transferred_away`: the user owns the ticket but someone else holds it.
 * - `held_by_me`: someone else owns the ticket and the user holds it.
 * All three are false when the backend reports transfers as disabled (`meta.transfers_enabled`).
 */
function withTransferState(item: TicketableItem, userId: string | null, transfersEnabled: boolean | undefined): TicketableItem {
  if (transfersEnabled === false) {
    return { ...(item as Ticket), transferable: false, transferred_away: false, held_by_me: false } as TicketableItem;
  }
  if (!userId || !("holder_id" in item || "user_id" in item)) return item;
  const ticket = item as Ticket;
  const holder = ticket.holder_id ?? null;
  const owned = ticket.user_id === userId;
  return {
    ...ticket,
    transferred_away: owned && holder !== null && holder !== userId,
    held_by_me: !owned && holder === userId,
    transferable: owned && (holder === null || holder === userId),
  } as TicketableItem;
}

function decodeUserId(token: string): string | null {
  try {
    return jwtDecode<TokenPayload>(token).sub ?? null;
  } catch {
    return null;
  }
}

export type TicketableType = "ticket" | "subscription";
export type TicketableItem = Ticket | Subscription;

@Component({ tag: "u-ticketable-list", shadow: false })
export class TicketableList extends UnidyComponent() {
  private currentUserId: string | null = null;
  private transfersEnabled: boolean | undefined;

  private unsubscribeAuth?: () => void;
  private hasLoaded = false;

  @State() items: TicketableItem[] = [];
  @State() loading = true;
  @State() error: string | null = null;

  /** Pagination metadata from the API response. */
  @Prop() paginationMeta: PaginationMeta | null = null;

  /** CSS selector for the target element where items will be rendered. */
  @Prop() target?: string;
  /** CSS classes to apply to the container element. */
  @Prop() containerClass?: string;

  /** Filter string for API queries (e.g., 'state=active;payment_state=paid'). */
  @Prop({ mutable: true }) filter = "";

  /** Number of items per page. */
  @Prop({ mutable: true }) limit = 10;
  /** Current page number. */
  @Prop({ mutable: true }) page = 1;

  /** Number of skeleton items to show while loading. Defaults to limit. */
  @Prop() skeletonCount?: number;
  /** If true, replaces all text content with skeleton loaders. */
  @Prop() skeletonAllText?: boolean = false;
  /** The type of ticketable items to list ('ticket' or 'subscription'). */
  @Prop() ticketableType!: TicketableType;

  /** Pagination store instance for external state management. Created automatically when not provided. */
  @Prop({ mutable: true }) store: PaginationStore | null = null;

  /** Fired when items are successfully fetched. Contains items and pagination metadata. */
  @Event() uTicketableListSuccess!: EventEmitter<{
    ticketableType: TicketableType;
    items: TicketableItem[];
    paginationMeta: PaginationMeta | null;
  }>;

  /** Fired when fetching items fails. Contains the error message. */
  @Event() uTicketableListError!: EventEmitter<{
    ticketableType?: TicketableType;
    error: string;
  }>;

  /** Refetch when a revoke or return action inside this list succeeds — ownership changed, so the ticket list is stale. */
  @Listen("uTicketTransferActionSuccess")
  async handleTransferActionSuccess(event: CustomEvent<{ action: string }>) {
    if (this.ticketableType === "ticket" && (event.detail.action === "revoke" || event.detail.action === "return")) {
      await this.loadData();
    }
  }

  @Watch("page")
  @Watch("limit")
  @Watch("filter")
  async fetchData() {
    // Skip when the host app tweaks props before auth lands — otherwise
    // loadData() would surface a "Failed to get ID token" error to the user.
    const auth = await Auth.getInstance();
    if (!auth || !(await auth.isAuthenticated())) return;
    await this.loadData();
  }

  async componentWillLoad() {
    if (!this.store) {
      this.store = createPaginationStore();
    }
    await waitForConfig();
    loadLocales(this.logger);
  }

  connectedCallback() {
    this.unsubscribeAuth = authOnChange("token", (newToken: string | null) => {
      if (newToken && this.hasLoaded) {
        this.loadData();
      }
    });
    if (this.hasLoaded && this.target) {
      this.renderToTarget();
    }
  }

  async componentDidLoad() {
    await waitForConfig();

    const authInstance = await Auth.getInstance();
    if (await authInstance.isAuthenticated()) {
      await this.loadData();
    }

    this.hasLoaded = true;
  }

  disconnectedCallback() {
    this.unsubscribeAuth?.();
  }

  private async loadData() {
    this.loading = true;
    this.error = null;

    if (!this.ticketableType) {
      this.logger.error("ticketable-type attribute is required");
      this.error = translateListError("ticketable.errors.fetch_failed", "Failed to load data", "internal_error");
      this.loading = false;
      this.uTicketableListError.emit({ error: this.error });
      return;
    }

    if (this.ticketableType !== "ticket" && this.ticketableType !== "subscription") {
      this.logger.error(`Invalid ticketable-type: ${this.ticketableType}. Must be 'ticket' or 'subscription'`);
      this.error = translateListError("ticketable.errors.fetch_failed", "Failed to load data", "internal_error");
      this.loading = false;
      this.uTicketableListError.emit({ error: this.error });
      return;
    }

    const auth = await Auth.getInstance();
    if (!auth) {
      this.logger.error("Auth instance not found");
      this.error = translateListError("ticketable.errors.fetch_failed", "Failed to load data", "internal_error");
      this.loading = false;
      this.uTicketableListError.emit({ error: this.error });
      return;
    }

    const idToken = await auth.getToken();
    if (typeof idToken !== "string") {
      this.error = translateListError("ticketable.errors.fetch_failed", "Failed to load data", "missing_id_token");
      this.loading = false;
      this.uTicketableListError.emit({ error: this.error });
      return;
    }

    try {
      this.currentUserId = decodeUserId(idToken);
      const unidyClient = await getUnidyClient();

      // URLSearchParams with ';' swapped for '&' lets consumers write compact filter strings.
      const filterArgs: Record<string, string> = Object.fromEntries(new URLSearchParams((this.filter || "").replace(/;/g, "&")).entries());

      const commonArgs = {
        page: this.page,
        perPage: this.limit,
        state: filterArgs.state,
        paymentState: filterArgs.payment_state,
        orderBy: filterArgs.order_by as "starts_at" | "ends_at" | "reference" | "created_at" | undefined,
        orderDirection: filterArgs.order_direction as "asc" | "desc" | undefined,
        serviceId: filterArgs.service_id ? Number(filterArgs.service_id) : undefined,
      };

      const [error, data] =
        this.ticketableType === "ticket"
          ? await unidyClient.tickets.list({
              ...commonArgs,
              ticketCategoryId: filterArgs.ticket_category_id,
            })
          : await unidyClient.subscriptions.list({
              ...commonArgs,
              subscriptionCategoryId: filterArgs.subscription_category_id,
            });

      if (error !== null || !data || !("results" in data)) {
        this.error = translateListError("ticketable.errors.fetch_failed", "Failed to load data", error);
        this.loading = false;
        this.uTicketableListError.emit({ error: this.error });
        return;
      }

      this.items = data.results;
      this.paginationMeta = data.meta;

      const transfersEnabled = (data.meta as { transfers_enabled?: boolean }).transfers_enabled;
      this.transfersEnabled = this.ticketableType === "ticket" ? transfersEnabled : undefined;
      if (typeof this.transfersEnabled === "boolean") {
        unidyClient.ticketTransfers.setEnabled(this.transfersEnabled);
      }

      if (this.store) {
        this.store.state.paginationMeta = data.meta;
      }

      this.loading = false;

      if (this.element.isConnected) {
        this.uTicketableListSuccess.emit({ ticketableType: this.ticketableType, items: this.items, paginationMeta: this.paginationMeta });
      }
    } catch (err) {
      this.logger.error("Unexpected error while loading data", err);
      this.error = translateListError("ticketable.errors.fetch_failed", "Failed to load data", "internal_error");
      this.loading = false;
      this.uTicketableListError.emit({ error: this.error });
    }
  }

  private buildRenderConfig() {
    const ticketableType = this.ticketableType;
    const transfersEnabled = this.transfersEnabled;
    return {
      valueTag: "ticketable-value",
      conditionalTag: "ticketable-conditional",
      isCurrencyKey: (key: string) => key === "price",
      resolveCurrency: (item: TicketableItem) => item.currency ?? "EUR",
      skeletonAllText: this.skeletonAllText,
      postProcess: (fragment: DocumentFragment, item: TicketableItem | undefined) => {
        for (const exportEl of fragment.querySelectorAll("u-ticketable-export")) {
          if (item) {
            exportEl.setAttribute("data-ticketable-id", item.id);
            exportEl.setAttribute("data-ticketable-type", ticketableType);
            const format = exportEl.getAttribute("format");
            const transferredAway = ticketableType === "ticket" && isTransferredAway(item as Ticket);
            const exportable = item.export_formats ? item.export_formats.includes(format) : !transferredAway && item.exportable_to_wallet;
            exportEl.setAttribute("exportable", exportable ? "true" : "false");
          } else {
            exportEl.setAttribute("exportable", "false");
          }
        }
        // Only tickets are transferable; forms in subscription templates stay unstamped.
        if (ticketableType === "ticket") {
          const transferEls = fragment.querySelectorAll("u-ticket-transfer-form, u-ticket-transfer-action");
          // Skeletons and lists of a brand with transfers disabled render no transfer controls at all.
          if (!item || transfersEnabled === false) {
            for (const el of transferEls) el.remove();
          } else {
            // Stamp ticket-id for the send form and the revoke/return buttons inside ticket templates.
            for (const el of transferEls) el.setAttribute("ticket-id", item.id);
          }
        }
      },
    };
  }

  componentDidRender() {
    if (this.target) {
      requestAnimationFrame(() => {
        if (this.element.isConnected) this.renderToTarget();
      });
    }
  }

  private renderToTarget() {
    const template = this.element.querySelector("template");
    if (!template) return;

    const targetElement = document.querySelector(this.target);
    if (!targetElement) {
      this.logger.warn("targetElement not found");
      return;
    }

    targetElement.innerHTML = "";
    renderListContent({
      target: targetElement,
      template,
      loading: this.loading,
      error: this.error,
      items: this.items.map((item) => withTransferState(item, this.currentUserId, this.transfersEnabled)),
      skeletonCount: this.skeletonCount || this.limit,
      config: this.buildRenderConfig(),
    });

    if (!this.loading && !this.error && this.items.length === 0) {
      const emptyEl = this.element.querySelector('[slot="empty"]');
      if (emptyEl) {
        const clone = emptyEl.cloneNode(true) as Element;
        clone.removeAttribute("hidden");
        clone.removeAttribute("slot");
        targetElement.appendChild(clone);
      }
    }
  }

  render() {
    if (this.error) {
      this.logger.error(`can't render content: ${this.error}`);
      return (
        <h1>
          {t("errors.prefix")} {this.error}
        </h1>
      );
    }

    const template = this.element.querySelector("template");
    if (!template) {
      this.logger.error("template not found");
      return <h1>No template found - fix config</h1>;
    }

    if (this.target) {
      return (
        <Host>
          <slot />
        </Host>
      );
    }

    if (!this.loading && !this.error && this.items.length === 0) {
      return (
        <Host>
          <slot name="empty" />
          <slot name="pagination" />
        </Host>
      );
    }

    const container = document.createElement("div");
    const config = this.buildRenderConfig();
    if (this.loading) {
      const skeletonCount = this.skeletonCount || this.limit;
      for (const _item of Array.from({ length: skeletonCount })) {
        container.appendChild(renderFragment(template, undefined, config));
      }
    } else {
      for (const item of this.items) {
        container.appendChild(renderFragment(template, withTransferState(item, this.currentUserId, this.transfersEnabled), config));
      }
    }

    return (
      <Host>
        <div class={this.containerClass} innerHTML={container.innerHTML} />
        <slot name="pagination" />
      </Host>
    );
  }
}
