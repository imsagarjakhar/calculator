declare module "planner:controller:*" {
  const mount: (
    scope: import("./runtime/controllerScope").ControllerScope,
  ) => void;
  export default mount;
}

declare module "planner:engine:report-files" {
  const files: {
    seal(html: string): Promise<string>;
    read(file: File): Promise<string>;
  };
  export default files;
}
