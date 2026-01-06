import {
  ActionGetResponse,
  ActionPostRequest,
  ACTIONS_CORS_HEADERS,
  createPostResponse,
} from "@solana/actions";
import {
  Connection,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import { ACTION_CACHE_INDICATOR } from "next/dist/next-devtools/dev-overlay/shared";
export const OPTIONS = GET;
import { Voting } from "../../../../voting-dapp/target/types/voting";
import { Program } from "@coral-xyz/anchor";
import * as anchor from "@coral-xyz/anchor";

const IDL = require("./voting.json");

export async function GET(request: Request) {
  const actionMetadata: ActionGetResponse = {
    icon: "https://imgs.search.brave.com/6zvSBMI05FOgs90-IJVVwqk3EmuwutTSCeXjWOdCdNM/rs:fit:500:0:1:0/g:ce/aHR0cHM6Ly91cy4x/MjNyZi5jb20vNDUw/d20vZXZlZ2VuZXNp/cy9ldmVnZW5lc2lz/MTQwOC9ldmVnZW5l/c2lzMTQwODAwMjI4/LzMwNjUwMjQzLXBl/YW51dC1idXR0ZXIu/anBnP3Zlcj02",
    title: "Vote for your favourite type of peanut butter!",
    description: "Vote between crunchy and smooth peanut butter.",
    label: "Vote",
    links: {
      actions: [
        {
          href: "/api/vote?candidate=Crunchy",
          label: "Vote for Crunchy",
        },
        {
          href: "/api/vote?candidate=Smooth",
          label: "Vote for Smooth",
        },
      ],
    },
  };
  return Response.json(actionMetadata, { headers: ACTIONS_CORS_HEADERS });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const candidate = url.searchParams.get("candidate");

  if (candidate != "Crunchy" && candidate != "Smooth") {
    return new Response("Invalid candidate ", {
      status: 400,
      headers: ACTIONS_CORS_HEADERS,
    });
  }

  const connection = new Connection("http://127.0.0.1:8899", "confirmed");
  const program: Program<Voting> = new Program(IDL, { connection });

  const body: ActionPostRequest = await request.json();
  let voter;

  try {
    voter = new PublicKey(body.account);
  } catch (error) {
    return new Response("Invalid account", {
      status: 400,
      headers: ACTIONS_CORS_HEADERS,
    });
  }

  const instruction = await program.methods
    .vote(candidate, new anchor.BN(1))
    .accounts({
      signer: voter,
    })
    .instruction(); // candidate_name , poll id

  const blockHash = await connection.getLatestBlockhash();
  const transaction = new Transaction({
    feePayer: voter,
    recentBlockhash: blockHash.blockhash,
    // lastValidBlockHeight: blockHash.lastValidBlockHeight,
  }).add(instruction);

  const response = await createPostResponse({
    fields: {
      transaction: transaction,
    },
  });

  return Response.json(response, { headers: ACTIONS_CORS_HEADERS });
}
