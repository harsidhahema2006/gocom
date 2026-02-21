/// <reference types="vite/client" />
/// <reference types="react" />
/// <reference types="react-dom" />

import * as React from 'react';

declare global {
    namespace JSX {
        interface IntrinsicElements {
            [elem: string]: any;
        }
        interface Element extends React.ReactElement<any, any> { }
        interface ElementClass extends React.Component<any, any> {
            render(): React.ReactNode;
        }
    }
}

declare module 'react/jsx-runtime' {
    namespace JSX {
        interface IntrinsicElements {
            [elem: string]: any;
        }
    }
}

declare module 'react' {
    interface Attributes {
        [key: string]: any;
    }
    namespace JSX {
        interface IntrinsicElements {
            [elem: string]: any;
        }
    }
}

export { };
