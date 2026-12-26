import { getRuntimeConfig } from "@/lib/settings";

/**
 * Cliente TypeScript para la API REST v2 de GNS3 con configuración dinámica en caliente.
 */

export interface GNS3Template {
  template_id: string;
  name: string;
  template_type: string;
  category: string;
  default_name_format: string;
  builtin?: boolean;
  compute_id?: string;
  symbol?: string;
  adapters?: number;
  ram?: number;
  console_type?: string;
  hda_disk_image?: string;
  hda_disk_interface?: string;
  image?: string;
  port_name_format?: string;
}

export interface GNS3Drawing {
  drawing_id: string;
  project_id: string;
  svg: string;
  x: number;
  y: number;
  z: number;
  locked?: boolean;
  rotation?: number;
}

export interface GNS3Port {
  adapter_number: number;
  port_number: number;
  name: string;
  short_name?: string;
  link_type?: string;
  data_link_types?: Record<string, string>;
}

export interface GNS3Node {
  node_id: string;
  name: string;
  status: "started" | "stopped" | "suspended";
  node_type: string;
  symbol?: string;
  locked?: boolean;
  z?: number;
  console?: number;
  console_type?: string;
  console_auto_start?: boolean;
  console_host?: string;
  aux?: number;
  ports?: GNS3Port[];
  custom_adapters?: any[];
  properties?: Record<string, any>;
  x: number;
  y: number;
}

export interface GNS3Project {
  project_id: string;
  name: string;
  status: "opened" | "closed";
  path: string;
  auto_open?: boolean;
  auto_close?: boolean;
  auto_start?: boolean;
  scene_width?: number;
  scene_height?: number;
}

export class GNS3Client {
  private baseUrl: string;
  private authHeader: string;

  constructor(host?: string, user?: string, pass?: string) {
    const cfg = getRuntimeConfig();
    const resolvedHost = host ?? cfg.gns3Host;
    const resolvedUser = user ?? cfg.gns3User;
    const resolvedPass = pass ?? cfg.gns3Pass;
    this.baseUrl = resolvedHost.replace(/\/+$/, "");
    const creds = Buffer.from(`${resolvedUser}:${resolvedPass}`).toString("base64");
    this.authHeader = `Basic ${creds}`;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}/v2${path.startsWith("/") ? path : `/${path}`}`;
    const headers = {
      Authorization: this.authHeader,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };

    const res = await fetch(url, {
      ...options,
      headers,
      signal: options.signal || AbortSignal.timeout(12000),
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`GNS3 API error [${res.status} ${res.statusText}] on ${path}: ${text}`);
    }

    if (res.status === 204) {
      return {} as T;
    }

    return (await res.json()) as T;
  }

  async checkStatus(): Promise<{ online: boolean; version: string; error?: string }> {
    try {
      const data = await this.request<{ version: string }>("/version", {
        signal: AbortSignal.timeout(3500),
      });
      return { online: true, version: data.version };
    } catch (e: any) {
      return { online: false, version: "", error: e.message };
    }
  }

  async getTemplates(): Promise<GNS3Template[]> {
    return this.request<GNS3Template[]>("/templates");
  }

  async getProjects(): Promise<GNS3Project[]> {
    return this.request<GNS3Project[]>("/projects");
  }

  async createProject(name: string): Promise<GNS3Project> {
    // Si ya existe un proyecto con ese nombre, reutilizarlo o abrirlo
    const projects = await this.getProjects();
    const existing = projects.find((p) => p.name === name);
    if (existing) {
      if (existing.status !== "opened") {
        await this.request(`/projects/${encodeURIComponent(existing.project_id)}/open`, { method: "POST" });
      }
      return existing;
    }

    return this.request<GNS3Project>("/projects", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  }

  async openProject(projectId: string): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}/open`, { method: "POST" });
  }

  async getProjectNodes(projectId: string): Promise<GNS3Node[]> {
    return this.request<GNS3Node[]>(`/projects/${encodeURIComponent(projectId)}/nodes`);
  }

  async getProjectLinks(projectId: string): Promise<any[]> {
    return this.request<any[]>(`/projects/${encodeURIComponent(projectId)}/links`);
  }

  async createNode(
    projectId: string,
    name: string,
    templateId: string,
    x: number,
    y: number,
    computeId = "local"
  ): Promise<GNS3Node> {
    return this.request<GNS3Node>(
      `/projects/${encodeURIComponent(projectId)}/templates/${encodeURIComponent(templateId)}`,
      {
        method: "POST",
        body: JSON.stringify({
          name,
          x,
          y,
          compute_id: computeId || "local",
        }),
      }
    );
  }

  async createLink(
    projectId: string,
    nodeAId: string,
    adapterA: number,
    portA: number,
    nodeBId: string,
    adapterB: number,
    portB: number
  ): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}/links`, {
      method: "POST",
      body: JSON.stringify({
        nodes: [
          { node_id: nodeAId, adapter_number: adapterA, port_number: portA },
          { node_id: nodeBId, adapter_number: adapterB, port_number: portB },
        ],
      }),
    });
  }

  async startProject(projectId: string): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}/nodes/start`, { method: "POST" });
  }

  async stopProject(projectId: string): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}/nodes/stop`, { method: "POST" });
  }

  async suspendProject(projectId: string): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}/nodes/suspend`, { method: "POST" });
  }

  async reloadProject(projectId: string): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}/nodes/reload`, { method: "POST" });
  }

  async duplicateNode(
    projectId: string,
    nodeId: string,
    x = 40,
    y = 40,
    z = 1
  ): Promise<GNS3Node> {
    return this.request<GNS3Node>(
      `/projects/${encodeURIComponent(projectId)}/nodes/${encodeURIComponent(nodeId)}/duplicate`,
      {
        method: "POST",
        body: JSON.stringify({
          x: Math.round(x),
          y: Math.round(y),
          z: Math.round(z),
        }),
      }
    );
  }

  async updateLink(
    projectId: string,
    linkId: string,
    payload: {
      suspend?: boolean;
      filters?: {
        frequency_drop?: number[];
        packet_loss?: number[];
        delay?: number[];
        corrupt?: number[];
        bpf?: string[];
      };
      nodes?: any[];
    }
  ): Promise<any> {
    return this.request(
      `/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(linkId)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  }

  async importProject(projectId: string, fileBytes: Buffer, name?: string): Promise<GNS3Project> {
    const qs = name ? `?name=${encodeURIComponent(name)}` : "";
    const url = `${this.baseUrl}/v2/projects/${encodeURIComponent(projectId)}/import${qs}`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: this.authHeader,
        "Content-Type": "application/octet-stream",
      },
      body: new Uint8Array(fileBytes),
      signal: AbortSignal.timeout(45000),
      cache: "no-store",
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Error importando proyecto (${res.status}): ${txt}`);
    }
    return (await res.json()) as GNS3Project;
  }

  async getSymbols(): Promise<{ symbol_id: string; filename: string; builtin: boolean; theme?: string }[]> {
    return this.request<any[]>("/symbols").catch(() => []);
  }

  async deleteProject(projectId: string): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" });
  }

  async getNode(projectId: string, nodeId: string): Promise<GNS3Node> {
    return this.request<GNS3Node>(
      `/projects/${encodeURIComponent(projectId)}/nodes/${encodeURIComponent(nodeId)}`
    );
  }

  async updateNode(
    projectId: string,
    nodeId: string,
    payload: Record<string, any>
  ): Promise<GNS3Node> {
    return this.request<GNS3Node>(
      `/projects/${encodeURIComponent(projectId)}/nodes/${encodeURIComponent(nodeId)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  }

  async startNode(projectId: string, nodeId: string): Promise<GNS3Node> {
    return this.request<GNS3Node>(
      `/projects/${encodeURIComponent(projectId)}/nodes/${encodeURIComponent(nodeId)}/start`,
      {
        method: "POST",
      }
    );
  }

  async stopNode(projectId: string, nodeId: string): Promise<GNS3Node> {
    return this.request<GNS3Node>(
      `/projects/${encodeURIComponent(projectId)}/nodes/${encodeURIComponent(nodeId)}/stop`,
      {
        method: "POST",
      }
    );
  }

  async reloadNode(projectId: string, nodeId: string): Promise<GNS3Node> {
    return this.request<GNS3Node>(
      `/projects/${encodeURIComponent(projectId)}/nodes/${encodeURIComponent(nodeId)}/reload`,
      {
        method: "POST",
      }
    );
  }

  async suspendNode(projectId: string, nodeId: string): Promise<GNS3Node> {
    return this.request<GNS3Node>(
      `/projects/${encodeURIComponent(projectId)}/nodes/${encodeURIComponent(nodeId)}/suspend`,
      {
        method: "POST",
      }
    );
  }

  async startLinkCapture(projectId: string, linkId: string, captureFileName?: string): Promise<any> {
    return this.request(
      `/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(linkId)}/start_capture`,
      {
        method: "POST",
        body: JSON.stringify({
          capture_file_name: captureFileName || `capture_${linkId.slice(0, 8)}.pcap`,
          data_link_type: "DLT_EN10MB",
        }),
      }
    );
  }

  async stopLinkCapture(projectId: string, linkId: string): Promise<any> {
    return this.request(
      `/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(linkId)}/stop_capture`,
      {
        method: "POST",
      }
    );
  }

  async downloadLinkPcap(
    projectId: string,
    linkId: string,
    maxWaitMs = 1500,
    maxBytes = 2 * 1024 * 1024
  ): Promise<Buffer> {
    const url = `${this.baseUrl}/v2/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(linkId)}/pcap`;
    const controller = new AbortController();
    const overallTimer = setTimeout(() => controller.abort(), maxWaitMs);

    try {
      const res = await fetch(url, {
        headers: { Authorization: this.authHeader },
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`No se pudo descargar PCAP (${res.status}): ${txt}`);
      }
      if (!res.body) {
        return Buffer.alloc(0);
      }

      const reader = res.body.getReader();
      const chunks: Buffer[] = [];
      let total = 0;
      let idleTimer: NodeJS.Timeout | null = null;

      try {
        while (total < maxBytes) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            chunks.push(Buffer.from(value));
            total += value.byteLength;
            if (idleTimer) clearTimeout(idleTimer);
            // Once initial buffered packets arrive, snap-finish after brief idle gap
            if (total >= 24) {
              idleTimer = setTimeout(() => controller.abort(), 300);
            }
          }
        }
      } catch (readErr: any) {
        if (readErr?.name !== "AbortError") {
          throw readErr;
        }
      } finally {
        if (idleTimer) clearTimeout(idleTimer);
        try {
          reader.releaseLock();
        } catch {}
      }

      return Buffer.concat(chunks);
    } catch (err: any) {
      if (err?.name === "AbortError") {
        return Buffer.alloc(0);
      }
      throw err;
    } finally {
      clearTimeout(overallTimer);
    }
  }
  async createTemplate(payload: Record<string, any>): Promise<GNS3Template> {
    return this.request<GNS3Template>("/templates", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async updateTemplate(templateId: string, payload: Record<string, any>): Promise<GNS3Template> {
    return this.request<GNS3Template>(`/templates/${encodeURIComponent(templateId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async deleteTemplate(templateId: string): Promise<any> {
    return this.request(`/templates/${encodeURIComponent(templateId)}`, { method: "DELETE" });
  }

  async getQemuImages(): Promise<{ filename: string; filesize: number; md5sum?: string }[]> {
    return this.request<{ filename: string; filesize: number; md5sum?: string }[]>(
      "/computes/local/qemu/images"
    );
  }

  async getEmulatorImages(
    emulator: "qemu" | "iou" | "dynamips" | "docker",
    computeId = "local"
  ): Promise<{ filename: string; filesize?: number; computeId: string }[]> {
    const safeCid = encodeURIComponent(computeId);
    if (emulator === "docker") {
      const list = await this.request<any[]>(`/computes/${safeCid}/docker/images`).catch(() => []);
      return Array.isArray(list)
        ? list
            .map((img) => ({ filename: String(img.image || img.filename || ""), computeId }))
            .filter((x) => !!x.filename)
        : [];
    }
    const list = await this.request<any[]>(`/computes/${safeCid}/${encodeURIComponent(emulator)}/images`).catch(() => []);
    return Array.isArray(list)
      ? list.map((img) => ({
          filename: String(img.filename || img.name || ""),
          filesize: img.filesize,
          computeId,
        }))
      : [];
  }

  async uploadEmulatorImage(
    emulator: "qemu" | "iou" | "dynamips",
    filename: string,
    bytes: Buffer,
    computeId = "local"
  ): Promise<void> {
    const url = `${this.baseUrl}/v2/computes/${encodeURIComponent(computeId)}/${emulator}/images/${encodeURIComponent(filename)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: this.authHeader,
        "Content-Type": "application/octet-stream",
      },
      body: new Uint8Array(bytes),
      signal: AbortSignal.timeout(120000),
      cache: "no-store",
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Error subiendo imagen (${res.status}): ${txt}`);
    }
  }

  async getComputes(): Promise<any[]> {
    return this.request<any[]>("/computes");
  }

  async updateProject(projectId: string, payload: Record<string, any>): Promise<GNS3Project> {
    return this.request<GNS3Project>(`/projects/${encodeURIComponent(projectId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async getProjectSnapshots(projectId: string): Promise<{ snapshot_id: string; name: string; created_at: number }[]> {
    return this.request<any[]>(`/projects/${encodeURIComponent(projectId)}/snapshots`).catch(() => []);
  }

  async createProjectSnapshot(projectId: string, name: string): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}/snapshots`, {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  }

  async restoreProjectSnapshot(projectId: string, snapshotId: string): Promise<any> {
    return this.request(
      `/projects/${encodeURIComponent(projectId)}/snapshots/${encodeURIComponent(snapshotId)}/restore`,
      {
        method: "POST",
      }
    );
  }

  async deleteProjectSnapshot(projectId: string, snapshotId: string): Promise<any> {
    return this.request(
      `/projects/${encodeURIComponent(projectId)}/snapshots/${encodeURIComponent(snapshotId)}`,
      {
        method: "DELETE",
      }
    );
  }

  async createEmptyProject(name: string): Promise<GNS3Project> {
    return this.request<GNS3Project>("/projects", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  }

  async closeProject(projectId: string): Promise<any> {
    return this.request(`/projects/${encodeURIComponent(projectId)}/close`, { method: "POST" });
  }

  async duplicateProject(projectId: string, name: string): Promise<GNS3Project> {
    return this.request<GNS3Project>(`/projects/${encodeURIComponent(projectId)}/duplicate`, {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  }

  async exportProject(projectId: string): Promise<Buffer> {
    const url = `${this.baseUrl}/v2/projects/${encodeURIComponent(projectId)}/export`;
    const res = await fetch(url, {
      headers: { Authorization: this.authHeader },
      signal: AbortSignal.timeout(45000),
      cache: "no-store",
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Error exportando proyecto (${res.status}): ${txt}`);
    }
    return Buffer.from(await res.arrayBuffer());
  }

  async deleteNode(projectId: string, nodeId: string): Promise<any> {
    return this.request(
      `/projects/${encodeURIComponent(projectId)}/nodes/${encodeURIComponent(nodeId)}`,
      { method: "DELETE" }
    );
  }

  async deleteLink(projectId: string, linkId: string): Promise<any> {
    return this.request(
      `/projects/${encodeURIComponent(projectId)}/links/${encodeURIComponent(linkId)}`,
      { method: "DELETE" }
    );
  }

  async getProjectDrawings(projectId: string): Promise<GNS3Drawing[]> {
    return this.request<GNS3Drawing[]>(`/projects/${encodeURIComponent(projectId)}/drawings`).catch(() => []);
  }

  async createDrawing(
    projectId: string,
    svg: string,
    x: number,
    y: number,
    z = 1
  ): Promise<GNS3Drawing> {
    return this.request<GNS3Drawing>(`/projects/${encodeURIComponent(projectId)}/drawings`, {
      method: "POST",
      body: JSON.stringify({ svg, x, y, z }),
    });
  }

  async updateDrawing(
    projectId: string,
    drawingId: string,
    payload: Partial<GNS3Drawing>
  ): Promise<GNS3Drawing> {
    return this.request<GNS3Drawing>(
      `/projects/${encodeURIComponent(projectId)}/drawings/${encodeURIComponent(drawingId)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  }

  async deleteDrawing(projectId: string, drawingId: string): Promise<any> {
    return this.request(
      `/projects/${encodeURIComponent(projectId)}/drawings/${encodeURIComponent(drawingId)}`,
      { method: "DELETE" }
    );
  }
}

let clientInstance: GNS3Client | null = null;
let clientConfigKey = "";

export function resetGNS3ClientCache() {
  clientInstance = null;
  clientConfigKey = "";
}

export function getGNS3Client(): GNS3Client {
  const cfg = getRuntimeConfig();
  const key = `${cfg.gns3Host}|${cfg.gns3User}|${cfg.gns3Pass}`;
  if (!clientInstance || clientConfigKey !== key) {
    clientInstance = new GNS3Client(cfg.gns3Host, cfg.gns3User, cfg.gns3Pass);
    clientConfigKey = key;
  }
  return clientInstance;
}
