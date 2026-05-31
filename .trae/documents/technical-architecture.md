## 1. 架构设计

```mermaid
graph TD
    subgraph "前端 Frontend"
        A["React + TypeScript"]
        B["Canvas 2D 渲染引擎"]
        C["Zustand 状态管理"]
        D["Tailwind CSS 样式"]
        E["物理模型计算模块"]
    end
    
    subgraph "后端 Backend"
        F["Express.js API"]
        G["SQLite 数据库"]
        H["数据持久化服务"]
    end
    
    A --> B
    A --> C
    A --> D
    C --> E
    A <-->|HTTP| F
    F --> H
    H --> G
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand
- **后端**：Express@4 + TypeScript
- **数据库**：SQLite (better-sqlite3)
- **初始化工具**：vite-init (react-express-ts模板)
- **图标库**：lucide-react

## 3. 路由定义

### 前端路由
| 路由 | 用途 |
|-------|------|
| / | 模拟主页面 - Canvas可视化 + 参数控制 |
| /history | 历史记录页面 - 工艺快照列表 |

### 后端API路由
| 方法 | 路由 | 用途 |
|-------|------|------|
| GET | /api/processes | 获取所有工艺参数记录 |
| GET | /api/processes/:id | 获取单个工艺记录详情 |
| POST | /api/processes | 保存新的工艺参数 |
| DELETE | /api/processes/:id | 删除工艺记录 |
| GET | /api/snapshots | 获取所有沉积快照 |
| POST | /api/snapshots | 保存新的沉积快照 |
| DELETE | /api/snapshots/:id | 删除快照 |

## 4. API 定义

```typescript
// 工艺参数
interface ProcessParams {
  id?: number;
  rfPower: number;           // 射频功率 (W)
  silaneFlow: number;        // 硅烷流量 (sccm)
  ammoniaFlow: number;       // 氨气流量 (sccm)
  pressure: number;          // 腔室压力 (Pa)
  temperature: number;       // 基片温度 (°C)
  depositionRate: number;    // 计算出的沉积速率 (nm/min)
  filmStress: number;        // 计算出的薄膜应力 (MPa)
  electronDensity: number;   // 电子密度 (m^-3)
  ionEnergy: number;         // 离子能量 (eV)
  createdAt?: string;
}

// 沉积快照
interface Snapshot {
  id?: number;
  processId: number;
  name: string;
  canvasData: string;        // Canvas图像数据URL
  thickness: number;         // 薄膜厚度 (nm)
  duration: number;          // 沉积时间 (s)
  createdAt?: string;
}

// API响应
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
```

## 5. 服务器架构图

```mermaid
graph LR
    A["API Controller"] --> B["Service Layer"]
    B --> C["Repository Layer"]
    C --> D["SQLite Database"]
    
    style A fill:#4f46e5
    style B fill:#7c3aed
    style C fill:#a855f7
    style D fill:#c084fc
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    PROCESS_PARAMS {
        INTEGER id PK
        REAL rf_power
        REAL silane_flow
        REAL ammonia_flow
        REAL pressure
        REAL temperature
        REAL deposition_rate
        REAL film_stress
        REAL electron_density
        REAL ion_energy
        DATETIME created_at
    }
    
    SNAPSHOT {
        INTEGER id PK
        INTEGER process_id FK
        TEXT name
        TEXT canvas_data
        REAL thickness
        REAL duration
        DATETIME created_at
    }
    
    PROCESS_PARAMS ||--o{ SNAPSHOT : "has many"
```

### 6.2 数据定义语言

```sql
-- 工艺参数表
CREATE TABLE IF NOT EXISTS process_params (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rf_power REAL NOT NULL,
    silane_flow REAL NOT NULL,
    ammonia_flow REAL NOT NULL,
    pressure REAL NOT NULL,
    temperature REAL NOT NULL,
    deposition_rate REAL NOT NULL,
    film_stress REAL NOT NULL,
    electron_density REAL NOT NULL,
    ion_energy REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 沉积快照表
CREATE TABLE IF NOT EXISTS snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    process_id INTEGER,
    name TEXT NOT NULL,
    canvas_data TEXT NOT NULL,
    thickness REAL NOT NULL,
    duration REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (process_id) REFERENCES process_params(id) ON DELETE CASCADE
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_process_created ON process_params(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_snapshot_process ON snapshots(process_id);
```

## 7. 物理模型计算

### 7.1 等离子体化学简化模型

```
电子密度 ne ∝ sqrt(P_rf) * (1 / p)
离子能量 Ei ∝ V_bias ∝ sqrt(P_rf)
解离度 α ∝ ne * Ei
```

### 7.2 边界层模型

```
边界层厚度 δ ∝ sqrt(D / v)
其中 D 为扩散系数，v 为流速

前驱体通量 Γ = -D * dC/dx
沉积速率 R ∝ Γ * α * S
其中 S 为黏附系数
```

### 7.3 薄膜应力模型

```
内应力 σ = σ0 + k1 * (Ei - E0) + k2 * (T_sub - T_ref)
包含本征应力和热应力分量
```
