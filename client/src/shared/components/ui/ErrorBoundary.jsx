import { Component } from 'react';
import { useLocation } from 'react-router-dom';
import { ErrorPage } from './ErrorPage.jsx';

/** Intercepte les erreurs de rendu pour éviter les écrans blancs. */
export class ErrorBoundary extends Component {
   constructor(props) {
      super(props);
      this.state = { error: null };
   }

   static getDerivedStateFromError(error) {
      return { error };
   }

   componentDidCatch(error, info) {
      console.error('[IPROFIC] Erreur de rendu :', error, info);
   }

   componentDidUpdate(previousProps) {
      if (previousProps.resetKey !== this.props.resetKey && this.state.error) {
         this.setState({ error: null });
      }
   }

   handleRetry = () => this.setState({ error: null });

   render() {
      if (this.state.error) {
         return (
            <ErrorPage
               compact={this.props.compact}
               title={this.props.title}
               message={this.state.error.message}
               onRetry={this.handleRetry}
            />
         );
      }

      return this.props.children;
   }
}

/** Réinitialise automatiquement la frontière lors d’un changement de route. */
export function AppErrorBoundary({ children }) {
   const location = useLocation();
   return (
      <ErrorBoundary
         resetKey={`${location.pathname}${location.search}`}
         compact={false}>
         {children}
      </ErrorBoundary>
   );
}
