export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
}

export const auth = {
  currentUser: {
    uid: 'local-user',
    email: 'local@example.com',
    displayName: 'Local User',
    photoURL: ''
  } as User
};

export const signInWithGoogle = async () => {
  return {};
};

export const logout = async () => {
  return {};
};

export const onAuthStateChanged = (auth: any, callback: (user: User | null) => void) => {
  callback(auth.currentUser);
  return () => {};
};

export class Timestamp {
  seconds: number;
  nanoseconds: number;

  constructor(seconds: number, nanoseconds: number) {
    this.seconds = seconds;
    this.nanoseconds = nanoseconds;
  }

  static now() {
    return Timestamp.fromDate(new Date());
  }

  static fromDate(date: Date) {
    return new Timestamp(Math.floor(date.getTime() / 1000), 0);
  }

  static fromMillis(milliseconds: number) {
    return new Timestamp(Math.floor(milliseconds / 1000), 0);
  }

  toDate() {
    return new Date(this.seconds * 1000);
  }

  toMillis() {
    return this.seconds * 1000;
  }
}

// Local Storage DB Mock
const getDb = () => {
  const data = localStorage.getItem('viora_db');
  if (data) {
    // Revive timestamps
    const parsed = JSON.parse(data);
    const reviveTimestamps = (obj: any): any => {
      if (!obj) return obj;
      if (typeof obj === 'object') {
        if (obj.seconds !== undefined && obj.nanoseconds !== undefined) {
          return new Timestamp(obj.seconds, obj.nanoseconds);
        }
        for (const key in obj) {
          obj[key] = reviveTimestamps(obj[key]);
        }
      }
      return obj;
    };
    return reviveTimestamps(parsed);
  }
  return {
    customers: {},
    invoices: {},
    products: {},
    settings: {
      profile: {
        shopName: 'My Local Shop',
        gstNumber: '',
        address: '',
        phone: '',
        email: 'local@example.com',
        isLoyaltyEnabled: true,
        currency: '₹'
      }
    }
  };
};

const saveDb = (db: any) => {
  localStorage.setItem('viora_db', JSON.stringify(db));
};

export const db = {};

export const collection = (db: any, path: string) => {
  return { path };
};

export const doc = (db: any, path: string, id?: string) => {
  return { path, id };
};

const generateId = () => Math.random().toString(36).substring(2, 15);

export const addDoc = async (collRef: any, data: any) => {
  const ds = getDb();
  if (!ds[collRef.path]) ds[collRef.path] = {};
  const id = generateId();
  ds[collRef.path][id] = { ...data, id };
  saveDb(ds);
  return { id };
};

export const setDoc = async (docRef: any, data: any, options?: any) => {
  const ds = getDb();
  if (!ds[docRef.path]) ds[docRef.path] = {};
  if (options?.merge) {
    ds[docRef.path][docRef.id] = { ...ds[docRef.path][docRef.id], ...data, id: docRef.id };
  } else {
    ds[docRef.path][docRef.id] = { ...data, id: docRef.id };
  }
  saveDb(ds);
};

export const updateDoc = async (docRef: any, data: any) => {
  const ds = getDb();
  if (!ds[docRef.path]) ds[docRef.path] = {};
  ds[docRef.path][docRef.id] = { ...ds[docRef.path][docRef.id], ...data };
  saveDb(ds);
};

export const deleteDoc = async (docRef: any) => {
  const ds = getDb();
  if (ds[docRef.path] && ds[docRef.path][docRef.id]) {
    delete ds[docRef.path][docRef.id];
    saveDb(ds);
  }
};

export const getDoc = async (docRef: any) => {
  const ds = getDb();
  const data = ds[docRef.path]?.[docRef.id];
  return {
    exists: () => !!data,
    data: () => data,
    id: docRef.id
  };
};

export const getDocFromServer = getDoc;

export const getDocs = async (queryRef: any) => {
  const ds = getDb();
  const path = queryRef.path;
  const items = Object.values(ds[path] || {});
  
  let sortedItems = items;
  if (queryRef.orderBy) {
    sortedItems = items.sort((a: any, b: any) => {
      const field = queryRef.orderBy.field;
      const dir = queryRef.orderBy.direction;
      let valA = a[field];
      let valB = b[field];
      if (valA instanceof Timestamp) valA = valA.toMillis();
      if (valB instanceof Timestamp) valB = valB.toMillis();
      
      if (valA < valB) return dir === 'desc' ? 1 : -1;
      if (valA > valB) return dir === 'desc' ? -1 : 1;
      return 0;
    });
  }

  if (queryRef.limit) {
    sortedItems = sortedItems.slice(0, queryRef.limit);
  }

  return {
    docs: sortedItems.map((item: any) => ({
      id: item.id,
      data: () => item
    }))
  };
};

export const query = (collRef: any, ...constraints: any[]) => {
  let q: any = { path: collRef.path };
  constraints.forEach(c => {
    if (c.type === 'orderBy') q.orderBy = c;
    if (c.type === 'limit') q.limit = c.value;
    if (c.type === 'where') {
      if (!q.where) q.where = [];
      q.where.push(c);
    }
  });
  return q;
};

export const orderBy = (field: string, direction: 'asc' | 'desc' = 'asc') => {
  return { type: 'orderBy', field, direction };
};

export const limit = (value: number) => {
  return { type: 'limit', value };
};

export const where = (field: string, op: string, value: any) => {
  return { type: 'where', field, op, value };
};

export const onSnapshot = (queryRef: any, callback: any, errorCb?: any) => {
  // Mock snapshot via interval for testing
  getDocs(queryRef).then(result => callback(result)).catch(err => {
    if (errorCb) errorCb(err);
  });
  const interval = setInterval(() => {
    getDocs(queryRef).then(result => callback(result)).catch(err => {
      if (errorCb) errorCb(err);
    });
  }, 5000);
  return () => clearInterval(interval);
};

export const writeBatch = (db: any) => {
  let operations: any[] = [];
  return {
    update: (docRef: any, data: any) => {
      operations.push({ type: 'update', docRef, data });
    },
    delete: (docRef: any) => {
      operations.push({ type: 'delete', docRef });
    },
    commit: async () => {
      const ds = getDb();
      operations.forEach(op => {
         if (op.type === 'update') {
           if (!ds[op.docRef.path]) ds[op.docRef.path] = {};
           ds[op.docRef.path][op.docRef.id] = { ...ds[op.docRef.path][op.docRef.id], ...op.data };
         } else if (op.type === 'delete') {
           if (ds[op.docRef.path]) delete ds[op.docRef.path][op.docRef.id];
         }
      });
      saveDb(ds);
    }
  };
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  console.error("Local DB Error:", error, operationType, path);
}
