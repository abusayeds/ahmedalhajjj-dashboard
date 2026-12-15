import { baseApi } from "./baseApi";

export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

export interface SupportCategory {
  id: string;
  label: string;
}

export interface SupportFaq {
  question: string;
  answer: string;
}

export interface SupportSettings {
  email: string;
  whatsapp: string;
  responseTime: string;
  categories: SupportCategory[];
  faqs: SupportFaq[];
}

export interface SupportTicket {
  _id: string;
  ticketNumber: string;
  user?: {
    _id: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    subscriptionType?: string | null;
    subscriptionStatus?: string;
  } | null;
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  platform?: "ios" | "android";
  appVersion?: string;
  status: TicketStatus;
  adminNotes?: string;
  replies: { message: string; sentBy?: string; sentAt: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface TicketListParams {
  status?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface TicketListResponse {
  success: boolean;
  message: string;
  pagination: {
    totalPage: number;
    currentPage: number;
    prevPage: number | null;
    nextPage: number | null;
    totalData: number;
    limit: number;
  };
  data: { tickets: SupportTicket[]; counts: Record<TicketStatus, number> };
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export const supportApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSupportSettings: builder.query<Envelope<SupportSettings>, void>({
      query: () => "/api/v1/support/info",
      providesTags: [{ type: "Support", id: "SETTINGS" }],
    }),
    updateSupportSettings: builder.mutation<Envelope<SupportSettings>, Partial<SupportSettings>>({
      query: (body) => ({ url: "/api/v1/support/settings", method: "PUT", body }),
      invalidatesTags: [{ type: "Support", id: "SETTINGS" }],
    }),
    getSupportTickets: builder.query<TicketListResponse, TicketListParams>({
      query: (params) => {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== "" && v !== null) qs.set(k, String(v));
        });
        return `/api/v1/support/tickets?${qs.toString()}`;
      },
      providesTags: [{ type: "Support", id: "LIST" }],
    }),
    updateSupportTicket: builder.mutation<
      Envelope<SupportTicket>,
      { id: string; status?: TicketStatus; adminNotes?: string }
    >({
      query: ({ id, ...body }) => ({ url: `/api/v1/support/tickets/${id}`, method: "PATCH", body }),
      invalidatesTags: [{ type: "Support", id: "LIST" }],
    }),
    replySupportTicket: builder.mutation<
      Envelope<SupportTicket>,
      { id: string; message: string; status?: TicketStatus }
    >({
      query: ({ id, ...body }) => ({ url: `/api/v1/support/tickets/${id}/reply`, method: "POST", body }),
      invalidatesTags: [{ type: "Support", id: "LIST" }],
    }),
  }),
});

export const {
  useGetSupportSettingsQuery,
  useUpdateSupportSettingsMutation,
  useGetSupportTicketsQuery,
  useUpdateSupportTicketMutation,
  useReplySupportTicketMutation,
} = supportApi;
