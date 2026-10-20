// LOW-STRICT модуль: any, as any, булев флаг вместо 3 состояний, throw для ошибок

export interface Order {
  id: string;
  items: any;                    // any — потеря типа
  isComplete: boolean;           // булев флаг вместо 3 состояний (pending/paid/cancelled)
}

export interface Result {
  ok: boolean;
  data?: any;                    // any
  error?: string;
}

export function processOrder(order: any): Result {  // any параметр
  if (!order.id) {
    throw new Error("missing order id");               // throw для управления потоком
  }
  if (!order.items) {
    return { ok: false, error: "no items" as any };    // as any
  }
  order.isComplete = true;                             // мутация булевого флага
  return { ok: true, data: order };
}

export function validateOrder(order: any): boolean {   // any параметр
  return order != null && order.id != null;
}
