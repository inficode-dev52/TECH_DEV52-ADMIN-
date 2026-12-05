import { Component, ReactNode } from "react";
export class Boundary extends Component<{ children: ReactNode }, { e: Error | null }> {
  state = { e: null as Error | null }; static getDerivedStateFromError(e: Error) { return { e }; }
  render() { return this.state.e ? <div className="min-h-dvh grid place-items-center p-6 text-center" role="alert"><div><h1 className="h-page">Something went wrong</h1><p className="text-slate-500 mt-2 text-sm">{this.state.e.message}</p><button className="btn-primary mt-4" onClick={() => location.reload()}>Reload</button></div></div> : this.props.children; }
}
