## 1. 架构设计

```mermaid
flowchart TD
    subgraph "浏览器前端"
        A["React SPA"] --> B["画布标注引擎"]
        A --> C["合规判定引擎"]
        A --> D["状态管理 Zustand"]
        A --> E["路由 React Router"]
        B --> F["Canvas 绘制层"]
        B --> G["矩形框选交互"]
        C --> H["面积计算"]
        C --> I["规则匹配"]
        D --> J["localStorage 持久化"]
    end
    subgraph "数据层"
        J --> K["浏览器 localStorage"]
    end
```

纯前端架构，无服务端依赖。所有计算和存储均在浏览器端完成。

## 2. 技术说明
- 前端框架：React 18 + TypeScript
- 样式方案：Tailwind CSS 3
- 构建工具：Vite
- 状态管理：Zustand（含 localStorage 中间件）
- 路由：React Router DOM v6
- 图标：lucide-react
- 初始化工具：vite-init（react-ts 模板）
- 后端：无
- 数据库：无，使用浏览器 localStorage

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 工作台页面：截图上传、画布标注、面积计算、行为勾选、合规判定 |
| /history | 历史记录页面：查看和删除历史自查记录 |

## 4. API 定义
无后端 API，所有数据通过 localStorage 读写。

## 5. 服务端架构图
无服务端。

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    CheckRecord {
        string id PK
        string imageName
        string imageDataUrl
        number imageWidth
        number imageHeight
        number createdAt
    }
    Annotation {
        string id PK
        string recordId FK
        string type
        number x
        number y
        number width
        number height
    }
    BehaviorCheck {
        string recordId FK
        boolean autoCountdown
        boolean shakeJump
        boolean countdownOver3s
        boolean closeButtonClear
    }
    ComplianceResult {
        string recordId FK
        boolean r1_closeBtnAreaRatio
        boolean r2_closeBtnPosition
        boolean r3_hotspotAreaRatio
        boolean r4_noAutoCountdown
        boolean r5_noShakeJump
        boolean r6_countdownDuration
        boolean r7_closeBtnClear
        boolean overallPass
        number closeBtnRatio
        number hotspotRatio
    }
    CheckRecord ||--o{ Annotation : has
    CheckRecord ||--|| BehaviorCheck : has
    CheckRecord ||--|| ComplianceResult : has
```

### 6.2 数据定义语言

TypeScript 类型定义：

```typescript
type AnnotationType = 'closeButton' | 'hotspot';

interface Annotation {
  id: string;
  recordId: string;
  type: AnnotationType;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BehaviorCheck {
  recordId: string;
  autoCountdown: boolean;
  shakeJump: boolean;
  countdownOver3s: boolean;
  closeButtonClear: boolean;
}

interface ComplianceResult {
  recordId: string;
  r1_closeBtnAreaRatio: boolean;
  r2_closeBtnPosition: boolean;
  r3_hotspotAreaRatio: boolean;
  r4_noAutoCountdown: boolean;
  r5_noShakeJump: boolean;
  r6_countdownDuration: boolean;
  r7_closeBtnClear: boolean;
  overallPass: boolean;
  closeBtnRatio: number;
  hotspotRatio: number;
}

interface CheckRecord {
  id: string;
  imageName: string;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  annotations: Annotation[];
  behavior: BehaviorCheck;
  result: ComplianceResult;
  createdAt: number;
}
```

localStorage 存储键：`tapcheck_records`，值为 `CheckRecord[]` 的 JSON 序列化字符串。
