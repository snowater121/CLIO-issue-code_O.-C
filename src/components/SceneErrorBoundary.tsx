import { Component, ReactNode } from "react";

interface Props { children: ReactNode; onError: () => void; }

/** 3D 묶음 파일을 받지 못했거나 그리다 실패해도 게임이 멈추지 않게 한다. */
export default class SceneErrorBoundary extends Component<Props, { failed: boolean }> {
  declare props: Props;
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) {
    console.warn("3D scene failed, falling back to 2D", error);
    this.props.onError();
  }
  render() { return this.state.failed ? null : this.props.children; }
}
