import { Component } from "react";

export class ErrorBoundary extends Component {
  constructor() {
    super(...arguments);
    this.state = {
      failed: false,
    };
  }
  static getDerivedStateFromError() {
    return {
      failed: true,
    };
  }
  componentDidCatch(valeur, info) {
    console.error(
      "[PageErrorBoundary]",
      this.props.routeName,
      valeur.message,
      info.componentStack
        ?.split(
          `
`,
        )
        .slice(0, 6).join(`
`),
    );
  }
  componentDidUpdate(valeur) {
    if (valeur.routeName !== this.props.routeName && this.state.failed) {
      this.setState({
        failed: false,
      });
    }
  }
  render() {
    return this.state.failed ? (
      <div className="page-error">
        <p className="page-error__title">{this.props.routeName}</p>
        <p className="page-error__body">Une erreur est survenue.</p>
      </div>
    ) : (
      this.props.children
    );
  }
}
