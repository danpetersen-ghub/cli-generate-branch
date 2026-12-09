# generate-branch

A small interactive terminal wizard that builds a Git branch name from an environment, ticket ID, and title.

## Run it

With Node.js 18 or newer:

```sh
npm install -g .
gb
```

The same command is also available as `generate-branch`.

You can run it directly from a checkout with:

```sh
node ./bin/generate-branch.js
```

The wizard lets you choose an environment (`dev`, `test`, or `prod`) with the arrow keys, then asks for a ticket ID (defaults to `12345` if blank) and a title. It copies the branch name to your clipboard and prints a ready-to-run `dgs <branch-name>` command. Whitespace in the ticket and title is converted to underscores.

Example branch: `dev/12345_update_login_page`
